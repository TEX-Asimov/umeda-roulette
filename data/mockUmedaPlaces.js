// Curated Umeda-area demo spots for instant zero-key presentation & fallback safety.
// All coordinates surround Osaka/Umeda Station in varied directions (N/NE/E/SE/S/SW/W/NW).

export const UMEDA_CENTER = {
  lat: 34.7024854,
  lng: 135.4959506,
};

export const MOCK_UMEDA_PLACES = [
  {
    id: "mock-shodogai-udon",
    lat: 34.7034,
    lng: 135.4981,
    rating: 4.3,
    userRatingCount: 640,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openNow: true,
    budgets: ["1000", "2000", "any"],
    parties: ["solo", "group"],
    purposes: ["quick30", "hearty"],
    keywords: ["うどん", "そば", "出汁", "早い", "우동", "소바", "국물", "빠른", "따뜻"],
    accentColor: "#FF6B35",
    ja: {
      name: "新梅田 立ち食いだしの蔵",
      category: "うどん・そば",
      address: "大阪市北区角田町9-26 新梅田食道街1F",
      catchphrase: "一人でも気兼ねゼロ！透き通る関西だしで¥1,000以下、15分で満足できる梅田の定番スポット。",
      vibeTags: ["〜¥1,000", "回転◎", "ひとり歓迎"],
      friendDirections: [
        "駅を出たら人の流れに乗って徒歩3分、まずは高架下の食道街エリアを目指そう。",
        "湯気と出汁の香りがしてきたらもうすぐ！上の入口写真と同じ赤い暖簾を探してね。",
        "カウンターに空きが見えたらサッと入って券売機でポチッと押すだけでOK。"
      ],
    },
    ko: {
      name: "신우메다 다시노쿠라 우동",
      category: "우동 · 소바",
      address: "오사카시 기타구 카쿠다초 9-26 신우메다 식도가 1F",
      catchphrase: "혼밥 눈치 제로! 맑은 간사이 육수로 ¥1,000 이하, 15분 만에 든든하게 끝내는 우메다 찐 맛집.",
      vibeTags: ["~¥1,000", "회전율 최고", "혼밥 환영"],
      friendDirections: [
        "역에서 나와 사람 흐름 따라 3분쯤 걸으면서 고가 아래 식도가 골목으로 들어가면 돼.",
        "따뜻한 육수 냄새가 나기 시작하면 거의 다 온 거야! 위 입구 사진의 빨간 노렌을 찾아봐.",
        "카운터 빈자리 보이면 바로 들어가서 자판기로 주문하면 5분 안에 나와."
      ],
    },
  },
  {
    id: "mock-ekimae-spice-curry",
    lat: 34.6996,
    lng: 135.4979,
    rating: 4.5,
    userRatingCount: 418,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openNow: true,
    budgets: ["1000", "2000", "any"],
    parties: ["solo", "group"],
    purposes: ["quick30", "hearty"],
    keywords: ["カレー", "辛い", "スパイス", "ランチ", "카레", "매운", "매콤", "스파이스", "향신료"],
    accentColor: "#F59E0B",
    ja: {
      name: "駅前スパイス食堂 カルダモン堂",
      category: "スパイスカレー",
      address: "大阪市北区梅田1-1-3 大阪駅前第3ビル B2F",
      catchphrase: "辛いもの気分にド真ん中！香ばしい2種あいがけカレーが¥980でサッと出てくる人気カウンター。",
      vibeTags: ["ピリ辛", "¥980", "30分以内"],
      friendDirections: [
        "駅前ビルの方向へまっすぐ4〜5分歩いて、エスカレーターで地下グルメ街へ降りよう。",
        "スパイスのいい香りが漂う角を曲がればすぐ！入口写真の黄色い看板が目印だよ。",
        "昼どきを過ぎた時間帯なら待たずにスッと座れるからサク飯に最高。"
      ],
    },
    ko: {
      name: "에키마에 스파이스 카르다몬당",
      category: "스파이스 카레",
      address: "오사카시 기타구 우메다 1-1-3 오사카 에키마에 제3빌딩 B2F",
      catchphrase: "매콤한 거 땡길 때 딱! 향긋한 2종 반반 카레가 ¥980으로 빠르게 나오는 인기 카운터 맛집.",
      vibeTags: ["매콤함", "¥980", "30분 컷"],
      friendDirections: [
        "에키마에 빌딩 쪽으로 4~5분만 쭉 걸어가서 에스컬레이터 타고 지하 식당가로 내려가.",
        "카레 향기가 확 풍기는 코너만 돌면 바로 보여! 위 사진 속 노란 간판이 입구야.",
        "지금처럼 애매한 시간대엔 줄도 짧아서 바로 먹고 나오기 딱 좋아."
      ],
    },
  },
  {
    id: "mock-whity-ramen",
    lat: 34.7017,
    lng: 135.5003,
    rating: 4.4,
    userRatingCount: 892,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openNow: true,
    budgets: ["1000", "2000", "any"],
    parties: ["solo", "group"],
    purposes: ["quick30", "hearty"],
    keywords: ["ラーメン", "豚骨", "麺", "こってり", "라멘", "돈코츠", "면", "진한"],
    accentColor: "#EF4444",
    ja: {
      name: "ホワイティ麺処 梅田一閃",
      category: "ラーメン",
      address: "大阪市北区小松原町 梅田地下街",
      catchphrase: "迷う暇なし！濃厚だけど重くない魚介豚骨ラーメンが注文5分で着丼するスピード名店。",
      vibeTags: ["濃厚スープ", "提供爆速", "〜¥1,000"],
      friendDirections: [
        "まずは雨にも濡れない地下ルートへ入って、東の飲食店ストリートを4分ほど歩こう。",
        "明るい木の提灯が並ぶエリアに入ったら、入口写真と同じ黒い暖簾をチェック。",
        "全席カウンター中心だから一人でも入りやすくて、ハッカソン後の糖分補給にも◎。"
      ],
    },
    ko: {
      name: "화이티 멘도코로 우메다 잇센",
      category: "라멘",
      address: "오사카시 기타구 코마츠바라초 우메다 지하상가",
      catchphrase: "고민할 시간도 아까울 때! 진하지만 깔끔한 해물 돈코츠 라멘이 주문 5분 만에 나오는 스피드 명점.",
      vibeTags: ["진한 육수", "초고속 서빙", "~¥1,000"],
      friendDirections: [
        "먼저 비 안 맞는 지하 통로로 내려가서 동쪽 식당가 거리를 4분 정도 쭉 걸어봐.",
        "밝은 나무 등불이 늘어선 구역에서 위 사진의 검은 노렌을 찾으면 바로 거기야.",
        "카운터석 위주라 혼밥도 부담 없고 해커톤 끝나고 에너지 충전하기에도 딱이야."
      ],
    },
  },
  {
    id: "mock-teishoku-kome",
    lat: 34.7031,
    lng: 135.4932,
    rating: 4.2,
    userRatingCount: 310,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openNow: true,
    budgets: ["1000", "2000", "any"],
    parties: ["solo", "group"],
    purposes: ["quick30", "hearty"],
    keywords: ["定食", "ご飯", "和食", "ラーメン以外", "米", "정식", "백반", "밥", "라멘 말고", "한끼"],
    accentColor: "#10B981",
    ja: {
      name: "炊きたて定食 梅田こめ屋",
      category: "和食・定食",
      address: "大阪市北区梅田3-1-1 商業フロア内",
      catchphrase: "ラーメン以外でちゃんと食べたい日に！炭火焼き魚や唐揚げ定食が¥950、ごはんおかわり自由。",
      vibeTags: ["ごはん派", "バランス◎", "ひとりOK"],
      friendDirections: [
        "駅の西側エリアへ向かって徒歩3分、大きなガラス張りのビル沿いに進もう。",
        "落ち着いた木のファサードと、入口写真の白いランチ看板を見つけたら到着！",
        "提供が早いから30分休憩でも温かい定食をゆっくり味わえるよ。"
      ],
    },
    ko: {
      name: "갓지은 정식 우메다 코메야",
      category: "일식 · 정식",
      address: "오사카시 기타구 우메다 3-1-1 상업 플로어 내",
      catchphrase: "라멘 말고 제대로 된 밥 먹고 싶을 때! 숯불 생선구이·가라아게 정식이 ¥950에 밥 리필 무료.",
      vibeTags: ["밥파 추천", "영양 밸런스", "혼밥 OK"],
      friendDirections: [
        "역 서쪽 방향으로 3분쯤 걸으면서 커다란 통유리 빌딩 라인을 따라 내려가면 돼.",
        "차분한 우드톤 외관이랑 위 사진 속 하얀 런치 입간판이 보이면 도착!",
        "음식이 금방 나와서 30분 컷으로도 따뜻한 한 끼 깔끔하게 해결할 수 있어."
      ],
    },
  },
  {
    id: "mock-chayamachi-roastery",
    lat: 34.7061,
    lng: 135.4986,
    rating: 4.6,
    userRatingCount: 527,
    priceLevel: "PRICE_LEVEL_INEXPENSIVE",
    openNow: true,
    budgets: ["1000", "2000", "any"],
    parties: ["solo", "group"],
    purposes: ["cafe", "quick30"],
    keywords: ["カフェ", "コーヒー", "静か", "作業", "甘い", "카페", "커피", "조용한", "디저트", "작업"],
    accentColor: "#8B5CF6",
    ja: {
      name: "茶屋町ロースタリー 灯",
      category: "スペシャルティカフェ",
      address: "大阪市北区茶屋町10-8 2F",
      catchphrase: "電源・Wi-Fi完備で静か！焙煎したてのカフェラテとプリンで頭をリセットできる隠れ家カフェ。",
      vibeTags: ["静か", "Wi-Fi・電源", "カフェ"],
      friendDirections: [
        "駅を出ておしゃれなブティックが並ぶ通りを北へ5分ほどぶらぶら歩こう。",
        "1階が小さな雑貨屋さんのビルを見つけたら、入口写真の階段横プレートを確認。",
        "2階に上がると外の賑やかさが嘘みたいに静かだから、そのまま窓際へどうぞ。"
      ],
    },
    ko: {
      name: "차야마치 로스터리 아카리",
      category: "스페셜티 카페",
      address: "오사카시 기타구 차야마치 10-8 2F",
      catchphrase: "콘센트·Wi-Fi 완비에 조용함! 갓 볶은 카페라떼와 푸딩으로 머리 식히기 좋은 숨은 아지트 카페.",
      vibeTags: ["조용함", "Wi-Fi·콘센트", "디저트"],
      friendDirections: [
        "역에서 나와 예쁜 편집숍들이 있는 거리를 따라 북쪽으로 5분쯤 산책하듯 걸어가.",
        "1층에 작은 소품샵이 있는 건물이 보이면 위 사진 속 계단 옆 간판을 확인해 줘.",
        "2층 올라가면 바깥 소음이 싹 사라지니까 편하게 창가 자리 잡으면 돼."
      ],
    },
  },
  {
    id: "mock-higashi-book-cafe",
    lat: 34.7003,
    lng: 135.5015,
    rating: 4.5,
    userRatingCount: 284,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openNow: true,
    budgets: ["2000", "any"],
    parties: ["solo", "group"],
    purposes: ["cafe"],
    keywords: ["カフェ", "珈琲", "ジャズ", "ケーキ", "落ち着く", "카페", "재즈", "케이크", "조용", "휴식"],
    accentColor: "#6366F1",
    ja: {
      name: "東梅田レコード＆喫茶 ノクターン",
      category: "喫茶・カフェ",
      address: "大阪市北区堂山町4-12 3F",
      catchphrase: "ハッカソンの余韻に浸るならここ。アナログレコードが流れる落ち着いた照明の大人カフェ。",
      vibeTags: ["落ち着く", "ジャズBGM", "夜カフェ◎"],
      friendDirections: [
        "賑やかなアーケードを少し抜けて、一本路地に入った静かなエリアへ徒歩5分。",
        "エレベーターホールの横に、上の入口写真と同じレコード型の看板が光っているよ。",
        "3階でドアを開ければゆったりソファ席。コーヒー1杯で深呼吸していこう。"
      ],
    },
    ko: {
      name: "히가시우메다 레코드&카페 녹턴",
      category: "킷사텐 · 카페",
      address: "오사카시 기타구 도야마초 4-12 3F",
      catchphrase: "해커톤 끝나고 여운 즐기기 딱! 아날로그 레코드가 흐르는 은은한 조명의 어른 감성 카페.",
      vibeTags: ["아늑한 분위기", "재즈 BGM", "야간 카페"],
      friendDirections: [
        "활기찬 아케이드를 살짝 지나서 조용한 골목 안쪽으로 5분 정도만 걸어 들어가.",
        "엘리베이터 입구 옆에 위 사진과 똑같은 레코드 모양 간판이 켜져 있을 거야.",
        "3층 문 열면 푹신한 소파석이 기다리고 있으니까 커피 한 잔하며 쉬어가자."
      ],
    },
  },
  {
    id: "mock-lucua-kushikatsu",
    lat: 34.7029,
    lng: 135.4945,
    rating: 4.3,
    userRatingCount: 735,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openNow: true,
    budgets: ["2000", "any"],
    parties: ["solo", "group", "afterparty"],
    purposes: ["hearty", "quick30"],
    keywords: ["串カツ", "大阪", "揚げ物", "ビール", "쿠시카츠", "튀김", "오사카", "맥주"],
    accentColor: "#F97316",
    ja: {
      name: "梅田串カツ まるサク",
      category: "串カツ・大阪名物",
      address: "大阪市北区梅田3-1-3 バル横丁 B2F",
      catchphrase: "ザクザク衣の大阪名物をサクッと！一人セットもグループ盛り合わせもコスパ最強の一軒。",
      vibeTags: ["大阪名物", "コスパ最強", "少人数◎"],
      friendDirections: [
        "駅直結だから移動ストレスゼロ！バル横丁の案内表示を追って徒歩2分だよ。",
        "にぎやかな提灯が並ぶエリアで、入口写真の赤×金サインを探してね。",
        "迷ったら「おまかせ5本＋ドリンク」セットを頼めば間違いなし！"
      ],
    },
    ko: {
      name: "우메다 쿠시카츠 마루사쿠",
      category: "쿠시카츠 · 오사카 명물",
      address: "오사카시 기타구 우메다 3-1-3 바루 요코초 B2F",
      catchphrase: "바삭한 오사카 명물을 가볍게! 혼술 세트도 단체 모둠도 가성비 최강인 찐 로컬 맛집.",
      vibeTags: ["오사카 명물", "가성비 갑", "소규모 추천"],
      friendDirections: [
        "역이랑 바로 이어져 있어서 이동 스트레스 제로! 바루 요코초 표지판 따라 2분만 가.",
        "북적북적한 등불 골목 안쪽에서 위 사진의 빨강×금색 간판을 찾으면 돼.",
        "뭐 시킬지 고민되면 '오마카세 5꼬치+음료' 세트로 시작하면 실패 없어!"
      ],
    },
  },
  {
    id: "mock-ohatsu-okonomiyaki",
    lat: 34.6991,
    lng: 135.5008,
    rating: 4.5,
    userRatingCount: 1120,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openNow: true,
    budgets: ["2000", "any"],
    parties: ["group", "afterparty", "solo"],
    purposes: ["hearty"],
    keywords: ["お好み焼き", "焼きそば", "鉄板", "粉もん", "오코노미야키", "야키소바", "철판", "든든"],
    accentColor: "#D97706",
    ja: {
      name: "お初天神 鉄板ぼて福",
      category: "お好み焼き・鉄板焼",
      address: "大阪市北区曾根崎2-8-14",
      catchphrase: "ふわとろ豚玉と熱々ソースがたまらない！2〜6人でシェアすれば満足度200%の鉄板ダイナー。",
      vibeTags: ["ふわとろ", "シェア◎", "王道大阪"],
      friendDirections: [
        "地下街を抜けてにぎやかな商店街アーチをくぐり、徒歩6分ほどまっすぐ進もう。",
        "ソースの香ばしい匂いに誘われたらそこがゴール！入口写真の鉄板マークが目印。",
        "豚玉とオムそばをみんなでシェアするとテーブルが一気に盛り上がるよ。"
      ],
    },
    ko: {
      name: "오하츠텐진 철판 보테후쿠",
      category: "오코노미야키 · 철판구이",
      address: "오사카시 기타구 소네자키 2-8-14",
      catchphrase: "폭신한 부타타마와 지글지글 소스 향! 2~6명이 나눠 먹으면 만족도 200%인 철판 다이너.",
      vibeTags: ["폭신식감", "쉐어 맛집", "오사카 정석"],
      friendDirections: [
        "지하상가를 빠져나와 활기찬 상점가 아치를 지나 6분 정도 쭉 걸어가면 돼.",
        "달큰한 소스 냄새가 코끝을 찌르면 거의 도착! 위 사진 속 철판 마크가 입구야.",
        "부타타마랑 오무소바 시켜서 같이 나눠 먹으면 분위기 확 살아나!"
      ],
    },
  },
  {
    id: "mock-doyama-yakitori-party",
    lat: 34.7042,
    lng: 135.5021,
    rating: 4.4,
    userRatingCount: 688,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openNow: true,
    budgets: ["2000", "any"],
    parties: ["afterparty", "group"],
    purposes: ["hearty"],
    keywords: ["居酒屋", "焼き鳥", "打ち上げ", "飲み会", "ビール", "이자카야", "야키토리", "뒤풀이", "회식", "술"],
    accentColor: "#EC4899",
    ja: {
      name: "炭火やきとり 梅田ベース",
      category: "居酒屋・焼き鳥",
      address: "大阪市北区堂山町1-21 1F",
      catchphrase: "ハッカソン打ち上げに最適！5〜8人で座れる広々テーブルと炭火串盛りで一気に乾杯できるお店。",
      vibeTags: ["打ち上げ◎", "大人数OK", "炭火焼き鳥"],
      friendDirections: [
        "駅前のにぎやかな大通りを渡って徒歩5分、赤い提灯が並んだ横丁エリアへGO！",
        "明るいガラス張りで中の盛り上がりがすぐ分かるよ。入口写真の暖簾をチェックしてね。",
        "入ってすぐ「5人以上で入れますか？」と声をかければ奥のテーブル席に案内してくれそう！"
      ],
    },
    ko: {
      name: "숯불 야키토리 우메다 베이스",
      category: "이자카야 · 야키토리",
      address: "오사카시 기타구 도야마초 1-21 1F",
      catchphrase: "해커톤 뒤풀이 최적! 5~8명 단체 테이블 완비, 숯불 꼬치 모둠에 바로 건배하기 좋은 핫플.",
      vibeTags: ["뒤풀이 최적", "단체석 OK", "숯불 야키토리"],
      friendDirections: [
        "역 앞 큰길을 건너 5분쯤 걸어가서 빨간 등불이 줄지은 골목으로 들어가면 돼!",
        "통유리라 안쪽 활기찬 분위기가 바로 보여. 위 사진 속 입구 노렌을 확인해 봐.",
        "들어가자마자 '5명 이상 자리 있나요?' 물어보면 안쪽 넓은 테이블로 안내해 줄 거야!"
      ],
    },
  },
  {
    id: "mock-grandfront-craftbeer",
    lat: 34.7056,
    lng: 135.4941,
    rating: 4.5,
    userRatingCount: 590,
    priceLevel: "PRICE_LEVEL_MODERATE",
    openNow: true,
    budgets: ["any", "2000"],
    parties: ["afterparty", "group"],
    purposes: ["hearty", "cafe"],
    keywords: ["クラフトビール", "バル", "ピザ", "おしゃれ", "打ち上げ", "맥주", "크래프트비어", "피자", "펍", "분위기"],
    accentColor: "#06B6D4",
    ja: {
      name: "梅田ブルワリー＆キッチン",
      category: "クラフトビール・バル",
      address: "大阪市北区大深町4-20 北館1F",
      catchphrase: "発表終わりのご褒美乾杯に！地元大阪クラフトビールと焼きたてピザを大人数でも楽しめる開放空間。",
      vibeTags: ["クラフトビール", "グループ◎", "開放的"],
      friendDirections: [
        "駅の北側コンコースを抜けて、広い広場を右手に見ながら徒歩4分。",
        "ウッドデッキのテラス席と入口写真のネオンサインが目に入ったら大正解！",
        "ノンアルやソフトドリンクも充実しているから全員でワイワイ乾杯できるよ。"
      ],
    },
    ko: {
      name: "우메다 브루어리 & 키친",
      category: "크래프트 비어 · 펍",
      address: "오사카시 기타구 오후카초 4-20 북관 1F",
      catchphrase: "발표 끝난 보상 건배로 최고! 오사카 로컬 수제맥주와 화덕 피자를 단체로 즐기는 쾌적한 공간.",
      vibeTags: ["수제맥주", "단체 환영", "탁 트인 공간"],
      friendDirections: [
        "역 북쪽 통로를 지나 넓은 광장을 오른쪽에 두고 4분만 직진하면 돼.",
        "우드 데크 테라스랑 위 사진 속 네온 간판이 눈에 들어오면 바로 도착!",
        "논알콜이랑 소프트드링크도 다양해서 팀원 다 같이 부담 없이 건배하기 좋아."
      ],
    },
  },
];

export const SPONSORED_COUPONS = [
  {
    code: "UMEDA-GDG-DRINK",
    expiresInSeconds: 1800,
    ja: {
      badge: "PR・ラッキースポット当選！",
      title: "ドリンク1杯無料クーポン",
      subtitle: "今この画面をスタッフに見せるとソフトドリンク or 生ビール1杯サービス（デモ演出）",
      cta: "クーポンを提示する",
      usedText: "提示済み（デモ）— 店舗送客モデル",
      pitch: "Google Ads 地域キャンペーン × 店舗の空席時間に確率ブーストするO2O広告モデル",
    },
    ko: {
      badge: "PR · 럭키 스팟 당첨!",
      title: "음료 1잔 무료 쿠폰",
      subtitle: "지금 이 화면을 직원에게 보여주면 소프트드링크 또는 생맥주 1잔 무료 (데모 연출)",
      cta: "쿠폰 사용하기",
      usedText: "사용 완료(데모) — 매장 방문 전환 완료",
      pitch: "Google Ads 지역 광고 × 한산한 시간대 당첨 가중치 부스트 O2O 모델",
    },
  },
  {
    code: "UMEDA-LUCKY-TOP",
    expiresInSeconds: 1800,
    ja: {
      badge: "PR・ラッキースポット当選！",
      title: "人気トッピング1品無料",
      subtitle: "味玉・チーズ・プチデザートから1つ無料追加！来店30分以内の限定特典（デモ演出）",
      cta: "クーポンを提示する",
      usedText: "提示済み（デモ）— 店舗送客モデル",
      pitch: "Google Ads 地域キャンペーン × 来店直前の決定瞬間を捉えるリワード広告",
    },
    ko: {
      badge: "PR · 럭키 스팟 당첨!",
      title: "인기 토핑 1개 무료",
      subtitle: "반숙계란·치즈·미니 디저트 중 1개 무료 추가! 30분 내 방문 한정 혜택 (데모 연출)",
      cta: "쿠폰 사용하기",
      usedText: "사용 완료(데모) — 매장 방문 전환 완료",
      pitch: "Google Ads 지역 광고 × 방문 직전 결정 순간을 잡는 리워드 광고 모델",
    },
  },
];

export function filterMockPlaces({ budget = "any", party = "solo", purpose = "quick30", mood = "", excludeIds = [] }) {
  const moodNorm = String(mood || "").trim().toLowerCase();
  const excludeSet = new Set(Array.isArray(excludeIds) ? excludeIds : []);

  const scored = MOCK_UMEDA_PLACES.map((place) => {
    let score = 0;
    if (budget === "1000") {
      if (place.priceLevel === "PRICE_LEVEL_INEXPENSIVE") score += 8;
      else if (place.priceLevel === "PRICE_LEVEL_MODERATE") score -= 6;
    } else if (budget === "any" || place.budgets.includes(budget)) {
      score += 3;
    }
    if (place.parties.includes(party)) score += 4;
    if (place.purposes.includes(purpose)) score += 4;
    if (purpose === "quick30" && place.purposes.includes("quick30") && !place.purposes.includes("cafe")) {
      score += 3;
    }

    if (moodNorm) {
      const hit = place.keywords.some((kw) => moodNorm.includes(kw.toLowerCase()) || kw.toLowerCase().includes(moodNorm));
      if (hit) score += 6;
      const hay = `${place.ja.name} ${place.ja.category} ${place.ko.name} ${place.ko.category}`.toLowerCase();
      if (hay.includes(moodNorm)) score += 4;
    }

    // Gentle nudge for rating
    score += (place.rating - 4.0) * 1.5;

    // Slight randomization for fun roulette variety among similarly scored spots
    score += Math.random() * 1.2;

    return { place, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const notExcluded = scored.filter((item) => !excludeSet.has(item.place.id));
  const primaryPool = notExcluded.length >= 3 ? notExcluded : scored;

  // Return top 7 candidates so the roulette always looks lively
  return primaryPool.slice(0, Math.min(7, primaryPool.length)).map((item) => item.place);
}
