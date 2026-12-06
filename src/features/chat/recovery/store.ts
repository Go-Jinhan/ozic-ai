import type { HistoryStorage } from '../../../lib/storage/snapshotStorage';
import type { AgeTierId } from '../content/ageTiers';
import { ChatSession, type ChatSnapshot } from '../session';
import type { OzicAttachedImage } from '../types';
import type { ChatTransport } from '../stream';
import {
  readHistory,
  type SavedConversation,
  type SavedHistory,
} from './history';

type LoadStatus =
  'loading' | 'ready' | 'corrupt' | 'unsupported' | 'read-error';
export interface HistorySnapshot extends ChatSnapshot {
  privateMode: boolean;
  loadStatus: LoadStatus;
  conversations: SavedConversation[];
  selectedConversationId: string | null;
  age: AgeTierId;
  saving: boolean;
  deleting: boolean;
  saveError: boolean;
}

const emptyHistory = (): SavedHistory => ({
  schemaVersion: 1,
  selectedConversationId: null,
  conversations: [],
});

export class ChatHistoryStore {
  private history = emptyHistory();
  private current: SavedConversation | null = null;
  private engine: ChatSession;
  private listeners = new Set<() => void>();
  private snapshot: HistorySnapshot = {
    turns: [],
    activeId: null,
    privateMode: false,
    loadStatus: 'loading',
    conversations: [],
    selectedConversationId: null,
    age: 'general',
    saving: false,
    deleting: false,
    saveError: false,
  };
  private loading: Promise<void> | null = null;
  private writing: Promise<boolean> | null = null;
  private revision = 0;
  private savedRevision = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private switching = false;

  constructor(
    transport: ChatTransport,
    private storage: HistoryStorage,
    private createId: () => string,
    private now: () => number = Date.now,
    private saveInterval = 500,
  ) {
    this.engine = new ChatSession(transport, createId);
    this.engine.subscribe(() => this.capture());
  }
  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private publish(change: Partial<HistorySnapshot> = {}) {
    this.snapshot = {
      ...this.snapshot,
      ...this.engine.getSnapshot(),
      conversations: this.history.conversations,
      selectedConversationId: this.current?.id ?? null,
      age: this.current?.selectedAge ?? 'general',
      ...change,
    };
    this.listeners.forEach((listener) => listener());
  }
  private blank(age: AgeTierId = 'general'): SavedConversation {
    const now = this.now();
    const id = this.createId();
    return {
      id,
      sessionId: `rn_${id}`,
      createdAt: now,
      updatedAt: now,
      selectedAge: age,
      turns: [],
    };
  }
  private capture() {
    if (this.switching || !this.current || this.snapshot.loadStatus !== 'ready')
      return;
    if (this.snapshot.privateMode) {
      this.publish();
      return;
    }
    const state = this.engine.getSnapshot();
    this.current = {
      ...this.current,
      turns: state.turns.map(
        ({ image: _image, images: _images, ...turn }) => turn,
      ),
      updatedAt: Math.max(this.current.updatedAt, this.now()),
    };
    this.history = {
      schemaVersion: 1,
      selectedConversationId: this.current.id,
      conversations: [
        this.current,
        ...this.history.conversations.filter(
          (item) => item.id !== this.current?.id && item.turns.length,
        ),
      ],
    };
    this.revision++;
    this.publish();
    this.schedule(state.activeId === null);
  }
  private adopt(conversation: SavedConversation) {
    this.switching = true;
    this.current = conversation;
    this.engine.restore(conversation.turns, conversation.sessionId);
    this.switching = false;
    this.publish();
  }
  load = (): Promise<void> => {
    if (this.snapshot.loadStatus === 'ready') return Promise.resolve();
    if (this.loading) return this.loading;
    this.publish({ loadStatus: 'loading' });
    this.loading = (async () => {
      try {
        const result = readHistory(await this.storage.read());
        if (result.kind === 'corrupt' || result.kind === 'unsupported') {
          this.publish({ loadStatus: result.kind });
          return;
        }
        this.history =
          result.kind === 'ready' ? result.history : emptyHistory();
        const selected = this.history.conversations.find(
          (item) => item.id === this.history.selectedConversationId,
        );
        this.adopt(selected ?? this.blank());
        this.publish({ loadStatus: 'ready' });
        // No automatic write on load; preserve the saved file until the user acts.
      } catch {
        this.publish({ loadStatus: 'read-error' });
      }
    })().finally(() => {
      this.loading = null;
    });
    return this.loading;
  };
  send = (
    question: string,
    age: AgeTierId = this.snapshot.age,
    image?: OzicAttachedImage | OzicAttachedImage[] | null,
    editId?: string,
  ) => {
    if (this.snapshot.loadStatus !== 'ready' || this.snapshot.deleting)
      return false;
    return this.engine.send(question, age, image, editId);
  };
  regenerate = (id: string, age: AgeTierId, resume = false) =>
    this.snapshot.loadStatus === 'ready' &&
    !this.snapshot.deleting &&
    this.engine.regenerate(id, age, resume);
  stop = (reason: 'cancelled' | 'interrupted' = 'cancelled') =>
    this.engine.stop(reason);
  setAge = (age: AgeTierId) => {
    if (
      !this.current ||
      this.snapshot.loadStatus !== 'ready' ||
      this.snapshot.deleting ||
      this.snapshot.activeId
    )
      return;
    this.current = { ...this.current, selectedAge: age };
    this.capture();
  };
  newConversation = (privateMode = false) => {
    if (this.snapshot.loadStatus !== 'ready' || this.snapshot.deleting)
      return false;
    this.stop('interrupted');
    this.publish({ privateMode });
    this.adopt(this.blank(this.snapshot.age));
    this.capture();
    return true;
  };
  openConversation = (id: string) => {
    if (this.snapshot.loadStatus !== 'ready' || this.snapshot.deleting)
      return false;
    this.stop('interrupted');
    const selected = this.history.conversations.find((item) => item.id === id);
    if (!selected) return false;
    this.publish({ privateMode: false });
    this.adopt(selected);
    this.history = { ...this.history, selectedConversationId: id };
    this.revision++;
    this.schedule(true);
    return true;
  };
  deleteConversation = async (id: string): Promise<boolean> => {
    if (this.snapshot.loadStatus !== 'ready' || this.snapshot.deleting)
      return false;
    if (!this.history.conversations.some((item) => item.id === id))
      return false;
    // Pause the only active stream so no event can race with deletion.
    this.stop('interrupted');
    this.publish({ deleting: true });
    this.history = {
      ...this.history,
      conversations: this.history.conversations.filter(
        (item) => item.id !== id,
      ),
    };
    this.revision++;
    if (this.current?.id === id)
      this.adopt(this.history.conversations[0] ?? this.blank());
    this.capture();
    const success = await this.flush();
    this.publish({ deleting: false });
    return success;
  };
  /** Also the explicit destructive recovery action after an unreadable file. */
  deleteAll = async (): Promise<boolean> => {
    if (this.snapshot.loadStatus === 'loading' || this.snapshot.deleting)
      return false;
    this.stop('interrupted');
    this.publish({ deleting: true });
    this.history = emptyHistory();
    this.publish({ privateMode: false });
    this.adopt(this.blank());
    this.publish({ loadStatus: 'ready' });
    this.capture();
    const success = await this.flush();
    this.publish({ deleting: false });
    return success;
  };
  private schedule(immediate: boolean) {
    if (immediate) {
      void this.flush();
      return;
    }
    if (this.timer || this.writing) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, this.saveInterval);
  }
  /** Serial writes coalesce deltas; a deletion waits until its latest revision is committed. */
  flush = (): Promise<boolean> => {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.writing) return this.writing;
    if (this.snapshot.loadStatus !== 'ready') return Promise.resolve(false);
    if (this.savedRevision === this.revision) return Promise.resolve(true);
    this.publish({ saving: true });
    this.writing = (async () => {
      while (this.savedRevision < this.revision) {
        const revision = this.revision;
        const value = JSON.stringify(this.history);
        try {
          await this.storage.write(value);
          this.savedRevision = revision;
          this.publish({ saveError: false });
        } catch {
          this.publish({ saveError: true });
          return false;
        }
      }
      return true;
    })().then((success) => {
      this.writing = null;
      this.publish({ saving: false });
      // A mutation may land between the worker's last await and this settlement.
      // Keep callers (especially delete) waiting for that revision too.
      if (success && this.savedRevision < this.revision) return this.flush();
      return success;
    });
    return this.writing;
  };
  suspend = () => {
    this.stop('interrupted');
    void this.flush();
  };
}
