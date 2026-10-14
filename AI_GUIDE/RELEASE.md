# 출시 준비 목록

P0에서는 문서와 빌드 프로필만 준비한다. Apple/Google/Expo 계정 생성, 결제, 인증서 발급, 앱 등록, 업로드·심사 제출은 수행하지 않았다. 실제 출시 단계의 최신 공식 안내를 다시 확인한다.

## 제품·운영 결정

- [ ] 게시 주체, 앱 표시명, bundle ID/package ID, Expo 소유자·project ID 확정
- [ ] 아이콘·스플래시·스크린샷·소개·지원 URL 준비 (현재 아이콘은 템플릿)
- [ ] 대상 국가·언어·최소 OS·태블릿·대상 연령 확정
- [ ] 앱 종료 후 대화 저장 수명·삭제·복구 방식 확정
- [ ] 실제 운영 API와 배포 버전, 테스트 환경 확정
- [ ] 서버 질문/답변·세션·IP 로깅 경로와 보관 정책 확인
- [ ] 개인정보처리방침·AI 안내 문구가 실제 데이터 처리와 일치하는지 확인
- [ ] 음성 입력을 넣는다면 마이크/음성 인식 권한과 데이터 처리 안내 확인
- [ ] 생성형 AI 콘텐츠의 사용자 신고/피드백·대응 흐름을 당시 스토어 기준으로 검토
- [ ] 로그인/계정을 도입할 경우 삭제·탈퇴·로그인 관련 스토어 요구 별도 검토

연령별 답변 모드가 있다는 사실만으로 앱의 아동 대상 배포 여부가 결정되지는 않는다. 의도한 사용자층과 스토어 등록 답변을 제품 담당자가 확정한다.

## 기술 검증

- [ ] P1~P4 기능 동등성 매트릭스 완료
- [ ] 실제 iPhone/Android에서 키보드·접근성·외부 링크·스트리밍 확인
- [ ] 느린 네트워크·끊김·백그라운드·강제 종료·재실행 확인
- [ ] `.env`·앱 번들·로그에 서버 비밀이나 사용자 대화가 불필요하게 포함되지 않음
- [ ] 개발용 임시 식별자와 템플릿 자산 교체
- [ ] frontend에서 EAS 연결 후 각 플랫폼 development/preview 빌드 설치 확인
- [ ] production 서명·버전·권한·정책 입력 확인
- [ ] TestFlight/Google Play 내부 테스트 후 검증 근거 기록

## 공식 확인 경로

- [EAS Build](https://docs.expo.dev/build/introduction/)
- [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play Developer Policy Center](https://play.google.com/about/developer-content-policy/)

이 문서는 심사 통과 보증이나 법률 검토 결과가 아니라 출시 시 수행할 작업 목록이다.
