// Isolated local fixture entry for Metro iOS/Android graph verification.
// This does not connect the renderer to src/app or call the chat API.
import { registerRootComponent } from 'expo';
import { AnswerMarkdown } from '../../src/features/answer';

function AnswerFixture() {
  return (
    <AnswerMarkdown
      content={
        '# Fixture\n**본문** [1]\n- 항목\n> 인용\n| 열 |\n| -- |\n| 값 |'
      }
      sources={[
        { title: 'Fixture source', url: 'https://example.test/source' },
      ]}
    />
  );
}

registerRootComponent(AnswerFixture);
