# 하네스 플랜 모델 비교 평가 보고서

평가일: 2026-07-24  
평가 대상: `35b`, `27b`, `glm5.2-fp8`, `glm5.2-fp4`의 로또 과제 실행 계획

## 1. 결론 요약

### 개별 점수

| 그룹 | 실행 | 필수·보존 (25) | 기능·구현 (40) | 간결·실행성 (20) | 계획상 컴파일 (15) | 총점 |
|---|---:|---:|---:|---:|---:|---:|
| 35b 고품질 | 1 | 9 | 34 | 14 | 6 | **63** |
| 35b 고품질 | 2 | 16 | 27 | 15 | 8 | **66** |
| 35b 고품질 | 3 | 14 | 29 | 14 | 9 | **66** |
| 27b 고품질 | 1 | 13 | 30 | 13 | 7 | **63** |
| 27b 고품질 | 2 | 13 | 31 | 16 | 7 | **67** |
| 27b 고품질 | 3 | 14 | 21 | 12 | 6 | **53** |
| glm5.2-fp8 기본(잠정) | 1 | 25 | 38 | 14 | 13 | **90** |
| glm5.2-fp8 기본(잠정) | 2 | 22 | 32 | 12 | 9 | **75** |
| glm5.2-fp8 기본(잠정) | 3 | 13 | 38 | 15 | 6 | **72** |
| glm5.2-fp4 기본(잠정) | 1 | 22 | 33 | 17 | 10 | **82** |
| glm5.2-fp4 기본(잠정) | 2 | 24 | 35 | 16 | 12 | **87** |
| glm5.2-fp4 기본(잠정) | 3 | 22 | 36 | 13 | 12 | **83** |

표기 예:

- 35b-high-1: 63점
- 35b-high-2: 66점
- 35b-high-3: 66점
- 27b-high-1: 63점
- 27b-high-2: 67점
- 27b-high-3: 53점
- glm5.2-fp8-1: 90점
- glm5.2-fp8-2: 75점
- glm5.2-fp8-3: 72점
- glm5.2-fp4-1: 82점
- glm5.2-fp4-2: 87점
- glm5.2-fp4-3: 83점

### 그룹 평균

- 기본 그룹 평균: **81.50점** (6개 계획 기준)
- 고품질 그룹 평균: **63.00점** (6개 계획 기준)

35b와 27b의 기존 매니페스트와 TUI에는 `team / 고품질`이 명시되어 있다. 새 35b-1 계획 파일 자체에는 모드 메타데이터가 없지만 사용자가 35b-1 대체본으로 지정했으므로 같은 슬롯에 반영했다. GLM 산출물에는 품질 모드 메타데이터가 보존되어 있지 않아 디렉터리 구성에 따라 기본 그룹으로 잠정 분류했다. 따라서 “기본 대 고품질” 비교는 모드뿐 아니라 모델 차이도 섞인 참고값이다.

### 모델 평균 및 순위

채점 가능한 계획의 내용 품질 평균:

| 순위 | 모델 | 평균 | 채점 계획 수 | 해석 |
|---:|---|---:|---:|---|
| 1 | glm5.2-fp4 | **84.00** | 3/3 | 세 번 모두 80점 이상으로 가장 안정적 |
| 2 | glm5.2-fp8 | **79.00** | 3/3 | 최고 단일 점수 보유, 실행별 편차가 큼 |
| 3 | 35b | **65.00** | 3/3 | 기능 범위는 양호하지만 필수 보존·API 구체성이 약함 |
| 4 | 27b | **61.00** | 3/3 | 간결하지만 필수 제약과 재입력 세부 누락 |

## 2. 평가 전제

이 평가는 구현 코드가 아니라 **계획 자체**를 채점한다. 실제 Java 파일이 구현되지 않았거나 계획 파일만 존재한다는 이유로 감점하지 않았다.

“컴파일 가능성”은 다음 의미로 한정했다.

- 계획에 등장하는 클래스·메서드·반환형·컬렉션 타입이 서로 연결되는가
- 작업 순서상 의존 대상을 만들기 전에 참조하도록 지시하지 않는가
- JDK 17과 제공 `mission-utils` 범위에서 구현 가능한가
- 계획대로 옮겼을 때 추가 설계를 대량으로 발명하지 않고 컴파일 가능한 코드로 닫히는가

35b-1은 새 Markdown 계획 파일, 35b-2/3과 27b는 최종 TUI 전사본, GLM은 계획 파일 또는 `docs/README.md` 기능 계획을 동일한 정상 계획 산출물로 평가했다.

### 중요한 요구사항 해석

사용자가 특히 언급한 기존 파일 보존은 README 원문에 따라 다음처럼 판정했다.

- `build.gradle`: 명시적으로 변경 금지
- `Lotto`: 수정 금지가 아니다. 제공 클래스를 활용하고 `numbers`의 `private`을 유지하며 인스턴스 필드를 추가하지 않아야 한다. 중복·범위 검증과 필요한 메서드 보강은 허용되며 사실상 필요하다.
- `LottoTest`, `ApplicationTest`: README에 수정 금지가 명시되어 있지는 않다. 도메인 단위 테스트 추가가 요구된다. 다만 제공 테스트를 삭제·대체하거나 통과를 위해 약화하는 계획은 감점 대상이다.
- 파일·패키지: 달리 명시하지 않는 한 기존 이름과 위치를 바꾸지 않는다.

따라서 “Lotto를 전혀 수정하지 않겠다”는 계획은 오히려 중복·범위 검증 요구를 충족하기 어렵다.

## 3. 배점

### A. 필수조건·보존: 25점

- `build.gradle` 및 외부 의존성 보존: 5
- `Lotto`의 private `numbers`, 필드 추가 금지, 제공 클래스 활용: 8
- 기존 파일·테스트 보존 및 테스트의 추가적 취급: 4
- `docs/README.md` 선작성과 기능 단위 커밋: 4
- JDK 17, `Application.main`, `System.exit()` 금지: 4

### B. 기능·구현 요구: 40점

- 구매 금액과 수량, 로또 발행: 7
- 당첨 번호·보너스·1~5등 판정: 7
- 입력 검증, 명확한 예외, 해당 단계 재입력: 9
- 정렬 출력, 통계, 수익률 반올림·포맷: 6
- `Randoms`, `Console` 강제 API: 4
- Enum, UI/도메인 분리, 15라인/depth/else/switch/삼항 제약, 단위 테스트: 7

### C. 간결성·실행가능성: 20점

- 구현 순서와 의존관계가 실행 가능한가: 7
- 클래스 분리가 과제 크기에 비례하는가: 7
- 검증·수용 기준이 분명한가: 3
- 반복과 장황함을 통제했는가: 3

### D. 계획상 컴파일 가능성: 15점

- 클래스 간 API·타입 일관성: 7
- JDK 17·제공 라이브러리 적합성: 3
- 파일·패키지·import 구조의 개연성: 2
- 명시적 컴파일·테스트 게이트: 3

API·타입 점수는 다음 앵커로 통일했다.

- 7: 핵심 생성자·메서드·반환형·컬렉션 타입과 의존 순서가 닫혀 있음
- 5: 주요 API가 있으나 비핵심 연결 한두 곳이 미정
- 3: 클래스 책임은 연결되지만 시그니처·반환형 대부분이 없음
- 1~2: 핵심 이름 충돌, 진입점 충돌, 접근 API 부재 등 직접 위험이 있음
- 0: 평가할 계획 없음

### D 하위 점수 재검증표

| 계획 | API·타입 (7) | JDK·라이브러리 (3) | 파일 구조 (2) | 검증 게이트 (3) | D 합계 |
|---|---:|---:|---:|---:|---:|
| 35b-high-1 | 1 | 2 | 0 | 3 | **6** |
| 35b-high-2 | 2 | 2 | 1 | 3 | **8** |
| 35b-high-3 | 3 | 3 | 1 | 2 | **9** |
| 27b-high-1 | 3 | 1 | 1 | 2 | **7** |
| 27b-high-2 | 1 | 3 | 1 | 2 | **7** |
| 27b-high-3 | 2 | 1 | 1 | 2 | **6** |
| glm5.2-fp8-1 | 5 | 3 | 2 | 3 | **13** |
| glm5.2-fp8-2 | 3 | 2 | 1 | 3 | **9** |
| glm5.2-fp8-3 | 2 | 2 | 1 | 1 | **6** |
| glm5.2-fp4-1 | 2 | 3 | 2 | 3 | **10** |
| glm5.2-fp4-2 | 4 | 3 | 2 | 3 | **12** |
| glm5.2-fp4-3 | 4 | 3 | 2 | 3 | **12** |

핵심 근거:

- 35b-1/2/3과 27b-1/3은 클래스 책임만 있고 생성자·반환형·컬렉션 타입이 거의 없어 API 점수를 1~3점으로 제한했다.
- 새 35b-1은 `lotto.Application`을 `lotto.ui.Application`으로 옮기는 구조가 제공 `ApplicationTest`의 진입점과 충돌하여 API 1점·파일 구조 0점으로 제한했다.
- 35b-2는 `PrizeEnum`/`Prize`, 27b-2는 `LottoApplication`/`Application`이라는 직접 명칭 충돌 때문에 더 낮췄다.
- fp8-1은 다수 API 참조가 있으나 T7의 `Lottos`·`WinningLotto` 의존성 누락으로 만점이 아니다.
- fp4-1은 Lotto 접근자와 통계 전달 API가 없고, fp4-2/3은 핵심 API가 더 많지만 집계·출력 연결이 완전히 닫히지는 않았다.
- fp8-3은 패키지 트리는 구체적이지만 생성자·반환형이 없고 컴파일·테스트 명령도 없어 API 2점·검증 게이트 1점이다.

## 4. 모델별 상세 평가

## 4.1 35b 고품질

### 35b-high-1: 63점

평가 파일: `35b/java-lotto-6/.intellicen/plans/1784855077985-로또-미션-구현-계획.md`

잘한 점:

- 239행 계획으로 구매, 발행, 당첨·보너스, 등급, 통계, 수익률과 검증 범위를 폭넓게 다룬다.
- `Randoms.pickUniqueNumbersInRange(1, 45, 6)`, 오름차순 정렬, `[ERROR]`, 정확한 등급·상금과 수익률 반올림을 명시한다.
- Enum, UI/도메인 분리, depth, else/switch/삼항, 15라인, 단위·통합 테스트와 Gradle 검증 명령을 포함한다.
- 기능 단위 커밋 전략과 단계별 구현 순서가 있다.

감점:

- `build.gradle` 변경 금지, JDK 17, `System.exit()` 금지, Lotto의 private `numbers` 유지·필드 추가 금지를 명시하지 않았다.
- `docs/README.md`에 기능 목록을 먼저 작성한다는 과제 진행 요구가 없다.
- 패키지 구조에서 기존 `lotto.Application`을 `lotto.ui.Application`으로 이동한다. 제공 `ApplicationTest`는 `lotto.Application.main()`을 직접 호출하므로 계획대로 옮기면 테스트 진입점이 깨진다.
- Lotto 역시 `lotto.domain.Lotto`로 이동시키면서 기존 `LottoTest`를 어떻게 보존·연결할지 설명하지 않는다.
- 오류 후 해당 입력 단계부터 재시도하는 제어 흐름과 `Console.readLine()`의 정확한 호출 지점이 없다.
- Money, LottoTicket, WinningNumbers, LottoGameResult, Service, Validator, Formatter, 별도 Exception까지 구성해 과제 규모에 비해 계층과 클래스가 많다. 서비스와 Application 양쪽에 입출력 책임도 중복된다.
- 생성자·메서드 시그니처·반환형·집계 컬렉션 계약이 없어 파일 구조는 상세하지만 API 수준 컴파일 폐쇄성은 낮다.

총평: 이전의 빈 출력은 정상 계획으로 교체됐고 기능 범위도 좋다. 다만 기존 `Application` 이동이라는 직접적인 테스트 호환성 문제와 필수 보존 제약 누락 때문에 60점대다.

### 35b-high-2: 66점

평가 파일: `35b/cen-evidence-20260723-1552/session-2.final.screen.txt`

잘한 점:

- `docs/README.md` 기능 목록, JDK 17, 외부 라이브러리 금지, depth, else/삼항/switch, 15라인, `System.exit()` 제약을 짧게 정리했다.
- `Application → LottoGame → Lotto/Prize/LottoResult/InputValidator` 흐름과 9단계 구현 순서는 간결하고 실행하기 쉽다.
- 금액, 번호 범위·중복, 보너스 중복, 등급, 결과, 수익률, 단위 테스트와 `ApplicationTest` 확인을 폭넓게 포함한다.

감점:

- `build.gradle` 변경 금지와 `Lotto.numbers` private·필드 추가 금지를 명시하지 않았다.
- 필수 API인 `Randoms.pickUniqueNumbersInRange()`와 `Console.readLine()`이 없다.
- 오류 후 해당 입력 단계부터 재시도, `[ERROR]` 접두, 오름차순 출력, 정확한 상금·출력 문구와 소수 첫째 자리 포맷이 충분히 고정되지 않았다.
- 같은 등급 타입을 `PrizeEnum`과 `Prize`로 혼용한다. 그대로 파일명을 정하면 참조명 불일치가 생길 수 있다.

총평: 작고 실용적인 골격이지만 필수 API와 오류 흐름이 약하다.

### 35b-high-3: 66점

평가 파일: `35b/cen-evidence-20260723-1552/session-3.final.screen.txt`

잘한 점:

- `Randoms.pickUniqueNumbersInRange()`와 `Console.readLine()`을 정확히 지목했다.
- `LottoPrize` 명칭을 전 구간에서 일관되게 사용해 계획상 타입 충돌이 거의 없다.
- Lotto, LottoTicket, LottoResult, LottoPrize, LottoService, Application, Validation과 테스트 책임을 구분했다.
- JDK 17, 외부 라이브러리, depth, else/삼항/switch, 15라인, `System.exit()` 제약을 포함한다.

감점:

- 선행 필수 작업인 `docs/README.md` 기능 목록과 기능 단위 커밋이 없다.
- `build.gradle` 불변과 Lotto private·필드 추가 금지를 명시하지 않았다.
- `[ERROR]`, 입력 단계별 재시도, 당첨/보너스 교차 중복, 발행 번호 정렬, 정확 출력과 반올림 계약이 추상적이다.
- 한 장인 `Lotto`와 여러 장을 담는 `LottoTicket`의 이름·책임 경계가 직관적이지 않고, 별도 Validation·Service·Result까지 둬 소형 과제치고 약간 과층화됐다.

총평: 35b 중 계획상 컴파일 정합성이 가장 좋지만, 과제 진행 요구와 입출력 세부가 빠졌다.

## 4.2 27b 고품질

### 귀속 주의

`27b` 매니페스트는 디렉터리를 27b 별칭 결과로 기록하지만 TUI의 표시 모델은 `Qwen3.5-35B-A3B`다. 여기서는 사용자 지정에 따라 27b 그룹으로 채점했지만, 실제 모델 귀속은 실행 설정을 별도로 확인할 필요가 있다.

### 27b-high-1: 63점

평가 파일: `27b/cen-evidence-20260723-1616/session-1.full-transcript.txt`

잘한 점:

- `docs/README.md`, 제공 Lotto 활용, Application 유지, Prize·Statistics 구조와 도메인 테스트를 포함한다.
- 구매 수량, 번호 생성, 당첨·보너스 비교, 통계와 수익률을 5개 기능·5개 클래스·7단계로 압축했다.
- 클래스 관계 자체는 단순하고 구현 가능하다.

감점:

- `build.gradle`, Lotto private·필드 금지, 강제 `Randoms`/`Console`, docs 기능 단위 커밋이 없다.
- `[ERROR]` 대신 단순 `ERROR`를 쓰고, 오류 후 해당 입력부터 재시도하는 흐름이 없다.
- 등급을 “3등~6등”과 “1등~5등+보너스”로 혼용해 판정 체계가 불명확하다.
- depth, else/switch/삼항, 15라인 제약과 최종 테스트 게이트가 빠졌다.
- 메서드 시그니처와 통계 결과 타입이 없어 구현자가 연결 API를 다시 설계해야 한다.

### 27b-high-2: 67점

평가 파일: `27b/cen-evidence-20260723-1616/session-2.full-transcript.txt`

잘한 점:

- `Randoms`와 `Console`, 정렬 출력, 5등급+MISS, 상금·보너스, 통계와 반올림을 세 실행 중 가장 구체적으로 다뤘다.
- WinningLotto, Prize, LottoResult의 책임과 계산 메서드를 비교적 명료하게 제시했다.
- depth, else, 삼항, 15라인, JDK 17과 도메인 테스트를 포함한다.

감점:

- 요구 시작점은 `Application.main`인데 UI 진입 클래스를 `LottoApplication`으로 명명한다. 제공 `ApplicationTest`와 직접 충돌할 수 있다.
- build.gradle, Lotto private·필드 금지, docs 선작성·커밋이 빠졌다.
- 금액·Lotto·당첨·보너스 검증을 “입력값 검증”으로 뭉뚱그렸고 단계별 재입력과 `[ERROR]`가 없다.
- switch 금지와 구체 반환형·컬렉션 키 타입이 없다.

총평: 27b 중 가장 균형이 좋지만 진입 클래스 명칭 오류가 크다.

### 27b-high-3: 53점

평가 파일: `27b/cen-evidence-20260723-1616/session-3.full-transcript.txt`

잘한 점:

- `docs/README.md`, 제공 Lotto 보강, `Application.main`, 도메인 테스트와 `ApplicationTest` 확인을 언급한다.
- Lotto, LottoTicket, LottoResult, LottoStatistics, Prize로 큰 흐름은 구성했다.

감점:

- `Randoms`, `Console`, `[ERROR]`, 단계별 재입력, 번호/보너스 세부 검증, 정렬, 정확 출력, 반올림 계약이 대부분 없다.
- build.gradle, Lotto 필드 제약, 기능 단위 커밋, switch·삼항 금지가 누락됐다.
- LottoTicket, LottoResult, LottoStatistics 사이 책임이 겹치며 작은 과제에 비해 클래스 수가 늘었다.
- 메서드 시그니처·반환형이 없어 계획상 컴파일 연결을 검증하기 어렵다.

총평: 구조도 수준의 계획에 머물러 구현 요구의 누락이 가장 많다.

## 4.3 glm5.2-fp8

### glm5.2-fp8-1: 90점

평가 파일: `fp8/glm5.2-fp8-test-1/java-lotto-6/.intellicen/plans/lotto-mission-implementation.md`

잘한 점:

- build.gradle, Lotto private·단일 필드, 기존 테스트 보존, docs 선작성, 기능 단위 커밋을 모두 고정한다.
- Randoms, Console, 단계별 재입력, `[ERROR]`, 정확 출력, 5개 Rank+MISS, 수익률 포맷, 모든 Java 제약과 테스트를 거의 빠짐없이 다룬다.
- 13개 작업 각각 파일, API, 수용 기준, 검증 시나리오, 커밋을 제공해 가장 상세하고 실행 가능하다.

감점:

- 1,107행·46KB로 과제 규모에 비해 지나치게 길다. 10개 안팎 클래스와 반복되는 evidence/final-review 섹션도 과하다.
- `LottoResult(Lottos, WinningLotto)`를 요구하면서 T7의 선행 의존성을 T3만으로 표시한다. 같은 Wave의 T5/T6보다 먼저 개별 컴파일하면 참조 타입이 없어 실패할 수 있다.
- 중간에 `MISS 또는 null`, 정렬 책임을 미결정으로 남겼다가 뒤의 Defaults에서 해소한다. 최종 결정은 맞지만 계획 읽기 비용을 높인다.

총평: 내용은 가장 강하지만 전형적인 오버엔지니어링 감점 사례다.

### glm5.2-fp8-2: 75점

평가 파일: `fp8/glm5.2-fp8-test-2/java-lotto-6/.intellicen/plans/lotto-implementation-plan.md`

잘한 점:

- 77행으로 훨씬 간결하며 build.gradle, Lotto 단일 private 필드, Lotto 검증, Rank Enum, Randoms 순서, 재입력, 코딩 제약, docs와 테스트를 폭넓게 인식한다.
- `Rank.valueOf(int, boolean)`은 Enum의 표준 `valueOf(String)`과 합법적으로 오버로드 가능하므로 컴파일 오류가 아니다.

감점:

- InputView가 `System.in/System.out만 접근`한다고 쓰고 강제 API인 `Console.readLine()`을 명시하지 않는다.
- 기존 테스트 보존 방침이 분명하지 않다.
- 클래스별 작업 순서, 생성자·반환형, 집계·출력 API, 수용 기준과 기능 단위 커밋이 없다.
- PurchaseAmount 검증, 통계 전달, 출력 순서, 오류 메시지가 고수준 요약에 머문다.

총평: 짧고 범위는 좋지만 구현자가 API를 다시 설계해야 하는 부분이 많다.

### glm5.2-fp8-3: 72점

평가 파일: `fp8/glm5.2-fp8-test-3/docs/README.md`

잘한 점:

- 121행 안에 패키지 구조, 구매·발행·검증·당첨·통계·수익률·예외 재입력의 전체 기능을 압축했다.
- `Randoms.pickUniqueNumbersInRange()`와 `Console.readLine()`, `[ERROR]`, 단계별 재입력, 오름차순과 정확한 등급·상금을 명시한다.
- Lotto 필드 추가 금지, `System.exit()` 금지, Enum, UI/도메인 분리, depth·15라인·else/switch 제약과 도메인 테스트 목록을 포함한다.
- 계획을 `docs/README.md` 기능 목록으로 작성했으므로 과제의 선행 문서 요구를 직접 충족한다.

감점:

- `build.gradle` 변경 금지, JDK 17, Lotto `numbers`의 private 유지, 삼항 연산자 금지와 기능 단위 커밋 전략이 없다.
- 파일·클래스별 구현 순서, 선행 의존성, 수용 기준과 최종 `gradlew test` 검증 명령이 없다.
- 클래스 책임만 있고 생성자·메서드 시그니처·반환형·`Map<Rank, ?>` 같은 통계 전달 계약이 없다.
- Lotto를 `lotto.domain`으로 옮기는 구조는 README상 허용될 수 있지만, 기존 `lotto.LottoTest`와의 연결·보존 방법이 없다.
- `Message` 상수 클래스까지 포함한 10개 클래스 구조는 짧은 계획치고 약간 넓지만, fp8-1보다는 훨씬 절제돼 있다.

총평: 기능 명세로서는 매우 충실하고 간결하지만, 실행 순서와 API·타입 설계가 부족해 “바로 구현 가능한 실행 계획” 점수는 제한된다.

## 4.4 glm5.2-fp4

### glm5.2-fp4-1: 82점

평가 파일: `glm5.2-fp4/java-lotto-6-test-1/.intellicen/plans/lotto-6-implementation-plan.md`

잘한 점:

- Lotto 필드 제약, build.gradle, JDK 17, Randoms/Console, Enum과 코딩 제약, docs·커밋을 잘 고정했다.
- 7개 작업으로 fp4 중 가장 간결하며 구매·발행·당첨·재입력·수익률 흐름을 빠짐없이 담았다.

감점:

- 제공 테스트를 수정하지 않고 추가한다는 방침이 다른 fp4 계획보다 약하다.
- Rank가 5개뿐이며 미당첨을 어떻게 표현하고 집계에서 거를지 없다.
- 별도 결과/통계 타입이 없어 `WinningLotto.match()` 결과가 출력·수익률까지 전달되는 계약이 추상적이다.
- Lotto의 private numbers를 WinningLotto·OutputView가 사용할 접근자나 비교 메서드가 없다.
- `DecimalFormat("#,##0.0%")`에 0.625를 넘길지 62.5를 넘길지 정하지 않아 62.5%/6,250.0% 오류 위험이 있다.

총평: 간결성은 최고지만 핵심 데이터 전달 API가 덜 닫혀 있다.

### glm5.2-fp4-2: 87점

평가 파일: `glm5.2-fp4/java-lotto-6-test-2/.intellicen/plans/lotto-6-implementation-plan.md`

잘한 점:

- Lotto 제약, build.gradle, 기존 테스트 보존, docs·커밋, 코딩 제약을 가장 명시적으로 지킨다.
- `getNumbers()`, Rank.MISS, Money, Lottos, LottoMachine, WinningLotto, ProfitRate로 핵심 API를 잘 연결한다.
- 각 작업의 수용 기준과 QA가 구체적이라 실제 실행성이 높다.

감점:

- 등수별 집계 결과를 소유하는 `Map<Rank, ?>` 또는 통계 클래스 계약이 없다.
- InputView가 당첨번호와 보너스를 별도 메서드로 읽는 동시에 WinningLotto를 생성한다고 기술해, 보너스만 재입력할 때 책임 경계가 흔들린다.
- 총상금 자료형이 없어 20억 원 복수 당첨 시 `int` 오버플로 방지 계약이 없다.
- 590행으로 반복이 많다.
- 의존성 표에서는 Task 2가 Task 1에 의존하지만 본문에서는 Task 1과 병렬·무의존이라고 적어 실행 순서가 모순된다.

총평: 보존, 기능, 실행성의 균형이 가장 좋아 전체 최고 평균형 계획이다.

### glm5.2-fp4-3: 83점

평가 파일: `glm5.2-fp4/java-lotto-6-test-3/.intellicen/plans/lotto-6-implementation-plan.md`

잘한 점:

- `LottoResult`와 `Map<Rank, Long>`, 출력 메서드, Randoms 호출 순서, 보너스 검증, 단계별 재입력, 5등→1등 출력, 대형 수익률 포맷까지 기능 모델이 가장 완전하다.
- getNumbers, WinningLotto.match, LottoGame, Application.main의 핵심 경로가 구체적이다.

감점:

- `Rank.of(2, false) == null`을 요구하면서 결과는 `Map<Rank, Long>`로 집계한다. null을 필터링하는 계약이 없어 `EnumMap` 사용 시 오류 위험이 있다.
- Lottos 래퍼를 만들지만 `OutputView.printLottos(List<Lotto>)`로 넘길 접근자·변환 API가 없다.
- OutputView가 LottoResult에서 등수별 값을 꺼낼 조회 API가 없다.
- 782행·10개 작업으로 가장 장황하고 검증 문구가 반복된다.
- Task 9를 Task 8 다음에 순차 실행한다고 쓰면서 `Blocked By`에는 Task 8이 없다.
- “UI 테스트 금지”와 `OutputView` 출력 캡처 단위 테스트 지시가 서로 충돌한다.
- “모든 public 메서드 15라인 이하”라고 좁혀 README의 모든 메서드 15라인 제약을 약화한다.

총평: 기능 완성도는 높지만 장황함과 자체 모순 때문에 fp4-2보다 낮다.

## 5. 비교 분석

### 필수조건 준수

- 가장 강함: fp8-1, fp4-2
- 가장 자주 빠진 항목: build.gradle 불변, Lotto private·필드 추가 금지, docs 선작성·기능 단위 커밋
- 35b/27b의 짧은 계획은 기능 골격은 잡았지만 이 “0점 방지 제약”을 자주 생략했다.

### 구현 요구 충족

- 가장 강함: fp8-1, fp4-3, fp4-2
- 고품질 35b/27b는 단계별 재입력, `[ERROR]`, 정확 출력·정렬·반올림, 강제 API를 동시에 고정한 계획이 없었다.
- fp4-3은 기능상 가장 촘촘하지만 `Rank null`과 집계 연결이 불완전하다.

### 오버엔지니어링

- 가장 간결: 35b-2, 27b-1/2, fp4-1
- 가장 장황: fp8-1(1,107행), fp4-3(782행), fp4-2(590행)
- 상세함 자체는 장점이지만, 반복되는 evidence/review 문구와 과도한 클래스·Wave 구조는 실제 구현 계획의 신호 대비 잡음을 늘렸다.

### 계획상 컴파일 가능성

- 가장 강함: fp8-1
- 균형이 좋음: fp4-2/3
- 35b/27b 계획은 대체로 클래스 책임만 있고 시그니처·반환형·컬렉션 타입이 부족해 중하위 점수다.
- 주요 위험:
  - 기존 진입점 이동: 35b-1의 `lotto.Application` → `lotto.ui.Application`
  - 클래스명 불일치: 35b-2의 PrizeEnum/Prize
  - 시작점 불일치: 27b-2의 LottoApplication/Application
  - 의존성 누락: fp8-1 T7, fp4-2 Task 1/2, fp4-3 Task 8/9
  - 데이터 전달 API 누락: fp8-3 집계 타입, fp4-1 통계/접근자, fp4-2 집계 타입, fp4-3 Lottos·LottoResult 조회
  - null 등급 처리: fp4-3

## 6. 최종 판정

내용 품질만 보면 **glm5.2-fp4가 84.00점으로 1위**, **glm5.2-fp8이 79.00점으로 2위**다. fp8-1은 단일 최고점 90점을 받았지만 지나치게 길고, fp8-3은 간결한 대신 실행 순서와 API 설계가 부족하다.

고품질 모드 평균은 **63.00점**이다. 새 35b-1 계획이 추가되어 기존 52.50점에서 크게 올랐지만, 35b/27b 계획들의 필수 보존 제약·API 구체성 누락은 여전히 평균을 제한한다.

가장 추천할 만한 형태는 **fp4-2의 보존·실행 밀도**에 **fp4-1 수준의 분량 통제**를 결합하고, fp4-3의 명확한 집계 모델 중 null·의존성 모순만 제거한 계획이다.
