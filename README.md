# INKWAVE

필압으로 연주하는 디지털 펜 신디사이저 — v0.1 프로토타입.

- `index.html`은 두 페이지로 가는 메인 화면, `synth.html` 하나가 신디사이저 앱 전체입니다 (HTML/CSS/JavaScript + Web Audio API, 외부 라이브러리 없음).
- 대상: Wacom MovinkPad의 Android Chrome. 마우스·터치는 고정 음량으로 동작합니다.
- 악기(INSTRUMENT): SYNTH는 WAVE에서 고른 합성음(기본 파형 4종과 합성 HARMONICA·SAX), HARMONICA·SAX·FLUTE·GUITAR·PIANO는 실제 녹음 샘플입니다. 기타와 피아노는 닿는 순간의 필압이 세기가 됩니다. 샘플 악기 버튼은 파일을 다 받은 뒤에 켜집니다. 파일과 출처·라이선스는 `samples/`와 `samples/CREDITS.md`에 있습니다.
- 모드: STYLO(2옥타브+C 건반), RIBBON(연속 음높이). DRAW는 v0.2 예정.
- 오른쪽 진단 패널에서 필압·기울기·이벤트 간격·오디오 지연을 확인할 수 있습니다.

## INKWAVE GLIDE (`glide.html`)

필압으로 조종하는 미니 게임. 펜을 세게 누르면 잉크 방울이 올라가고 힘을 빼면 내려갑니다. 기둥 사이 틈을 통과할 때마다 1점.

- 필압이 곧 높이입니다(왼쪽 막대가 현재 필압). 오른쪽 위 `필압 범위`로 꼭대기에 닿는 필압 세기를 가볍게/보통/세게 중에서 고릅니다.
- 마우스·손가락은 필압이 없으므로 화면의 위아래 위치로 조종합니다.
