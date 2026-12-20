// The aerial image stays north-up. The large arrow points to the destination,
// and the blue mark follows the phone only when an absolute heading is available.
(() => {
  const dialog = $("nav-dialog");
  const dial = $("nav-dial");
  const image = $("nav-map");
  const copy = {
    ja: {
      close: "閉じる", refresh: "現在地を更新", show: "コンパスを表示", hide: "地図だけ見る",
      locating: "現在地を確認しています…", loading: "航空写真を読み込んでいます…",
      noGps: "現在地を確認できません。位置情報を許可して再試行するか、Googleマップを開いてください。",
      noMap: "航空写真を読み込めません。Googleマップで道順を確認できます。",
      legend: "青のA は現在地、赤のB はお店です。",
      arrow: "赤い矢印はお店の方向です。曲がる方向ではありません。上が北です。",
      heading: "青い印はスマホの向きです。",
      direct: "直線距離", walk: "徒歩", minutes: "分",
      route: "水色の線が徒歩ルートです。",
      points: "徒歩ルートを取得できません。地図は位置のみを示しています。",
      warning: "徒歩ルートはベータ版です。歩道や歩行者用通路が表示されない場合があります。",
      near: "目的地の近くです。入口を確認してください。"
    },
    ko: {
      close: "닫기", refresh: "내 위치 갱신", show: "나침반 보기", hide: "지도만 보기",
      locating: "현재 위치를 확인하고 있어요…", loading: "항공 지도를 불러오고 있어요…",
      noGps: "현재 위치를 확인할 수 없어요. 위치를 허용하고 다시 시도하거나 구글 지도를 열어 주세요.",
      noMap: "항공 지도를 불러오지 못했어요. 구글 지도에서 경로를 볼 수 있어요.",
      legend: "파란색 A는 내 위치, 빨간색 B는 가게예요.",
      arrow: "빨간 화살표는 가게까지의 직선 방향이에요. 위쪽이 북쪽이에요.",
      heading: "파란 표시는 휴대전화가 향한 쪽이에요.",
      direct: "직선거리", walk: "도보", minutes: "분",
      route: "하늘색 선이 걸어갈 길이에요.",
      points: "도보 경로를 찾지 못해 두 위치만 표시했어요.",
      warning: "도보 경로는 시험 운용 중으로 일부 인도나 보행자 통로가 빠질 수 있어요.",
      near: "가게 근처예요. 입구를 확인해 주세요."
    }
  };
  let session;

  function clearMap() {
    if (image.src.startsWith("blob:")) URL.revokeObjectURL(image.src);
    image.removeAttribute("src");
    image.hidden = true;
    $("nav-legend").hidden = true;
    $("nav-warning").hidden = true;
  }

  function stop() {
    if (!session) return;
    session.request?.abort();
    if (session.watch != null) navigator.geolocation.clearWatch(session.watch);
    window.removeEventListener("deviceorientationabsolute", orientation);
    window.removeEventListener("deviceorientation", orientation);
    session = null;
    clearMap();
  }

  function describeDirection() {
    const { text, distance } = session;
    const near = distance < 12;
    dial.hidden = distance == null || near || session.hideDial;
    $("nav-toggle").hidden = distance == null || near || image.hidden;
    $("nav-toggle").textContent = session.hideDial ? text.show : text.hide;
    $("nav-direction").hidden = distance == null || (session.hideDial && !near);
    $("nav-direction").textContent = near ? text.near :
      [text.arrow, dial.classList.contains("has-heading") ? text.heading : ""].join(" ");
  }

  function orientation(event) {
    if (!session) return;
    let heading = event.webkitCompassHeading;
    if (!Number.isFinite(heading) && event.absolute && Number.isFinite(event.alpha)) {
      heading = 360 - event.alpha;
    }
    if (!Number.isFinite(heading) || heading < 0) return;
    dial.style.setProperty("--heading", (heading + (screen.orientation?.angle || 0)) + "deg");
    if (!dial.classList.contains("has-heading")) {
      dial.classList.add("has-heading");
      describeDirection();
    }
  }

  async function listenForHeading(current) {
    try {
      const sensor = window.DeviceOrientationEvent;
      if (!sensor) return;
      if (sensor.requestPermission && await sensor.requestPermission(true) !== "granted") return;
      if (current !== session) return;
      window.addEventListener("deviceorientationabsolute", orientation);
      window.addEventListener("deviceorientation", orientation);
    } catch {
      // GPS and the north-up bearing also work without an orientation sensor.
    }
  }

  function showDistance(current) {
    const { text, distance, meters, minutes } = current;
    $("nav-distance").textContent = meters && minutes
      ? text.walk + " " + minutes + text.minutes + " · " + meters + " m"
      : text.direct + " " + distance + " m";
  }

  async function loadMap(current, origin) {
    const { text, destination } = current;
    current.request?.abort();
    const request = new AbortController();
    current.request = request;
    current.lastOrigin = origin;
    current.lastFetch = Date.now();
    current.meters = current.minutes = null;
    $("nav-status").textContent = text.loading;
    try {
      const response = await fetch("/api/walking-map", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin, destination, lang: state.lang }),
        signal: request.signal,
      });
      if (!response.ok) throw new Error("Map unavailable");
      const blob = await response.blob();
      if (request.signal.aborted) return;
      clearMap();
      image.src = URL.createObjectURL(blob);
      await image.decode();
      if (request.signal.aborted) return;
      image.hidden = false;
      $("nav-legend").hidden = false;
      const routed = response.headers.get("X-Walking-Route") === "yes";
      current.meters = response.headers.get("X-Walking-Meters");
      current.minutes = response.headers.get("X-Walking-Minutes");
      $("nav-warning").hidden = !routed;
      $("nav-status").textContent = routed ? text.route : text.points;
      showDistance(current);
      describeDirection();
    } catch {
      if (request.signal.aborted) return;
      clearMap();
      current.hideDial = false;
      describeDirection();
      $("nav-status").textContent = text.noMap;
    }
  }

  function locate() {
    stop();
    const text = copy[state.lang];
    const { lat, lng } = state.winner;
    const current = { text, destination: { lat, lng }, hideDial: false };
    session = current;
    dial.classList.remove("has-heading");
    describeDirection();
    $("nav-distance").textContent = "";
    $("nav-status").textContent = text.locating;
    function unavailable() {
      if (session !== current) return;
      current.request?.abort();
      current.distance = current.lastOrigin = null;
      current.hideDial = false;
      clearMap();
      describeDirection();
      $("nav-distance").textContent = "";
      $("nav-status").textContent = text.noGps;
    }
    if (!navigator.geolocation) return unavailable();
    listenForHeading(current);
    current.watch = navigator.geolocation.watchPosition(({ coords }) => {
      if (session !== current) return;
      const origin = { lat: coords.latitude, lng: coords.longitude };
      current.distance = calcDist(origin.lat, origin.lng, lat, lng);
      $("nav-arrow").style.transform = "rotate(" + calcBearing(origin.lat, origin.lng, lat, lng) + "deg)";
      const previous = current.lastOrigin;
      if (!previous || (Date.now() - current.lastFetch >= 20000 &&
          calcDist(previous.lat, previous.lng, origin.lat, origin.lng) >= 25)) {
        loadMap(current, origin);
      }
      showDistance(current);
      describeDirection();
    }, unavailable, { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 });
  }

  function openGuide() {
    const text = copy[state.lang];
    stopAutoRotate();
    $("nav-name").textContent = state.winner.name;
    $("nav-close").textContent = text.close;
    $("nav-refresh").textContent = text.refresh;
    $("nav-demo").textContent = I18N[state.lang].sampleResult;
    $("nav-demo").hidden = state.lastMeta.placesMode === "live";
    $("nav-legend").textContent = image.alt = text.legend;
    $("nav-warning").textContent = text.warning;
    $("nav-external").textContent = $("ui-open-maps").textContent;
    setMapLink($("nav-external"), $("open-maps-btn").getAttribute("href"));
    clearMap();
    dialog.showModal();
    dialog.scrollTop = 0;
    locate();
  }

  $("nav-toggle").onclick = () => {
    session.hideDial = !session.hideDial;
    describeDirection();
  };
  $("nav-refresh").onclick = locate;
  dialog.addEventListener("close", stop);
  $("show-map").onclick = openGuide;
  $("enable-compass-btn").onclick = openGuide;
})();
