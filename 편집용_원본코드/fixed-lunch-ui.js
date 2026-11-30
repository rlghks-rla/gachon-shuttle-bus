if(!baselineMode&&appliedOperation.kind==='capacity'){
 const actions=document.getElementById('useOperations').parentElement,mode=document.getElementById('operationMode'),result=document.getElementById('operationResult');
 document.getElementById('applyOperations').remove();
 operatingCard.innerHTML='<h2>시나리오 2 · 점심 38인승 대체 운행</h2><div class="fixed-lunch"><p><b>적용 시간</b> 12:00~13:00 고정</p><p><b>운행 차량</b> 기존 흰 버스 38인승 1대 · 추가 차량 없음</p><p><b>배차 계획</b> 현황의 출발 시각 유지 · 기본 시간표는 방향별 15분 간격</p><p><b>대체 방식</b> 22 → 38 → 22 → 38<br><strong>38 → 38 → 38 → 38</strong></p></div><p class="hint">점심 하행과 연결 상행을 같은 38인승 차량에 배정합니다. 그 외 운행 계획은 현황 그대로입니다. 복귀가 늦으면 실제 출발은 지연됩니다. GTFS 시간표를 업로드하여 적용하면 이 고정 대안보다 우선합니다.</p>';
 operatingCard.append(actions,mode,result);
 document.getElementById('useOperations').textContent='업로드 시간표 해제 · 점심 고정 대안 사용';
 const beforeFixedStatus=refreshOperationStatus;refreshOperationStatus=function(){beforeFixedStatus();if(!customTimetable)mode.textContent='적용 중: 점심 38인승 고정 대안 · 현황 수요 공통 사용'};refreshOperationStatus();
}
