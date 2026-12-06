# UI-multi-image-notice — 다중 이미지·로고 회전·업데이트 안내

- 담당: Claude / 브랜치: main(D-014) / 기존 미커밋 변경 보존

## 범위

- `src/features/chat/{types,request,stream,session,ChatInputBar,ChatScreen}.ts(x)`, `recovery/store.ts`
- `src/features/chat/UpdateNoticeBanner.tsx`, `src/lib/storage/noticeCounter.ts` (신규)
- `tests/chat.test.cjs`

## 내용

1. 이미지 최대 5장 일괄 선택, 입력창 상단 썸네일·개별 삭제·개수 표시. 요청은 `images[]`로 전송하고 기존 서버 호환을 위해 첫 장을 `image`로도 보낸다. 다중 첨부 시 요청 크기 제한(3MB) 때문에 장당 base64 상한을 낮춘다.
2. 답변 생성 중 답변 헤더 로고를 10초 1회전으로 회전, 종료 시 정지.
3. 채팅 상단 업데이트 배너. 버전 키별 확인 횟수를 기기 로컬(expo-file-system, 웹은 localStorage)에 저장하고 3회 노출 또는 닫기 시 영구 비표시. AsyncStorage는 미설치라 기존 저장 방식을 사용한다.

## 범위 밖

서버·원본 웹 수정 없음. 서버가 `images`를 아직 처리하지 않으면 첫 장만 반영될 수 있다.
