(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MATH_QUESTIONS = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function normalizeText(str) {
    if (str == null) return '';
    return String(str)
      .trim()
      // Full-width ASCII to half-width
      .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/\u3000/g, ' ')
      .replace(/\s+/g, ' ');
  }

  function stripUnits(s) {
    return s
      .replace(/^\$/, '')
      .replace(/\s*(cm\^?2|cm2|cm²|cm\^?3|cm3|cm³|m\/s|km\/h|km|kg|ml|m|g|l|元|蚊|dollars?|hrs?|hours?|mins?|minutes?|secs?|seconds?|°c|%|％|本|段|棵|條|部|個|粒|塊|包|枝|張|盒|頁|份|次|歲|人|隻|瓶|本簿)$/i, '')
      .trim();
  }

  function parseNumericOrFraction(raw) {
    let s = stripUnits(normalizeText(raw)).replace(/,/g, '');
    // Handle space-separated digits in integers like "300 000"
    if (/^\d{1,3}(\s\d{3})+$/.test(s)) {
      s = s.replace(/\s+/g, '');
    }
    // Mixed number: "3 13/25"
    let m = s.match(/^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (m) {
      const whole = parseInt(m[1], 10);
      const num = parseInt(m[2], 10);
      const den = parseInt(m[3], 10);
      if (den === 0) return null;
      const sign = whole < 0 ? -1 : 1;
      return { value: whole + sign * (num / den), type: 'mixed', num: Math.abs(whole) * den + num, den };
    }
    // Simple fraction: "43/80"
    m = s.match(/^(-?\d+)\s*\/\s*(\d+)$/);
    if (m) {
      const num = parseInt(m[1], 10);
      const den = parseInt(m[2], 10);
      if (den === 0) return null;
      return { value: num / den, type: 'fraction', num, den };
    }
    // Decimal or integer
    if (/^-?\d+(\.\d+)?$/.test(s)) {
      return { value: parseFloat(s), type: 'decimal', rawNum: s };
    }
    return null;
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function numQ(cfg) {
    const tol = cfg.tol != null ? cfg.tol : 1e-6;
    return {
      id: cfg.id,
      world: cfg.world,
      topic: cfg.topic,
      zh: cfg.zh,
      en: cfg.en,
      svgId: cfg.svgId,
      inputType: 'text',
      placeholder: cfg.placeholder || '輸入答案',
      unit: cfg.unit || '',
      answerDisplay: cfg.answerDisplay,
      hint: cfg.hint,
      explanation: cfg.explanation,
      validate(raw) {
        if (cfg.extraMatch && cfg.extraMatch(normalizeText(raw))) {
          return { correct: true };
        }
        const p = parseNumericOrFraction(raw);
        if (!p) return { correct: false };
        if (cfg.wrongChecks) {
          for (const wc of cfg.wrongChecks) {
            if (Math.abs(p.value - wc.val) < tol) {
              return { correct: false, feedback: wc.feedback };
            }
          }
        }
        if (cfg.requireInteger && !Number.isInteger(Math.round(p.value * 1e9) / 1e9)) {
          return { correct: false, feedback: '這題需要填寫整數喔！' };
        }
        return { correct: Math.abs(p.value - cfg.expected) < tol };
      }
    };
  }

  function fracQ(cfg) {
    // cfg: exactNum, exactDen, allowMixedOrImproper (default true), requireSimplified (default true)
    const g = gcd(cfg.exactNum, cfg.exactDen);
    const simpNum = cfg.exactNum / g;
    const simpDen = cfg.exactDen / g;
    const expectedVal = simpNum / simpDen;
    return {
      id: cfg.id,
      world: cfg.world,
      topic: cfg.topic,
      zh: cfg.zh,
      en: cfg.en,
      svgId: cfg.svgId,
      inputType: cfg.inputType || 'fraction',
      placeholder: cfg.placeholder || '例：3/4 或 1 2/3',
      unit: cfg.unit || '',
      answerDisplay: cfg.answerDisplay,
      hint: cfg.hint,
      explanation: cfg.explanation,
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        if (!p) return { correct: false };
        if (Math.abs(p.value - expectedVal) < 1e-6) {
          if (p.type === 'decimal' && !cfg.allowDecimal) {
            return { correct: false, feedback: '請以分數作答喔（例如 a/b 或 帶分數）！' };
          }
          if (cfg.requireSimplified !== false && (p.type === 'fraction' || p.type === 'mixed')) {
            if (gcd(p.num, p.den) > 1) {
              return { correct: false, feedback: '數值對了！不過要記得約至最簡分數喔！' };
            }
          }
          return { correct: true };
        }
        return { correct: false };
      }
    };
  }

  function mcQ(cfg) {
    const target = String(cfg.correctKey).toUpperCase();
    return {
      id: cfg.id,
      world: cfg.world,
      topic: cfg.topic,
      zh: cfg.zh,
      en: cfg.en,
      svgId: cfg.svgId,
      inputType: 'mc',
      options: cfg.options,
      correctKey: target,
      answerDisplay: cfg.answerDisplay,
      hint: cfg.hint,
      explanation: cfg.explanation,
      validate(raw) {
        return { correct: normalizeText(raw).toUpperCase() === target };
      }
    };
  }

  function algQ(cfg) {
    return {
      id: cfg.id,
      world: cfg.world,
      topic: cfg.topic,
      zh: cfg.zh,
      en: cfg.en,
      svgId: cfg.svgId,
      inputType: 'algebra',
      placeholder: cfg.placeholder || '輸入代數式',
      unit: cfg.unit || '',
      answerDisplay: cfg.answerDisplay,
      hint: cfg.hint,
      explanation: cfg.explanation,
      validate(raw) {
        let s = normalizeText(raw)
          .replace(/\s+/g, '')
          .replace(/×/g, '*')
          .replace(/÷/g, '/')
          .replace(/^\$/, '')
          .replace(/^\((.+)\)$/, '$1');
        if (cfg.stripOuterUnit) s = cfg.stripOuterUnit(s);
        if (cfg.feedbackChecks) {
          for (const fc of cfg.feedbackChecks) {
            if (fc.re.test(s)) return { correct: false, feedback: fc.feedback };
          }
        }
        return { correct: cfg.patterns.some(re => re.test(s)) };
      }
    };
  }

  const QUESTIONS_P2 = [
    numQ({
      id: 1, world: 1, topic: '大數與數位',
      zh: '在「49 720 318」這個數中，百萬位數字和萬位數字相差多少？',
      en: 'In the number 49 720 318, what is the difference between the digits in the millions place and the ten thousands place?',
      expected: 7, requireInteger: true, placeholder: '輸入相差數字', unit: '', answerDisplay: '7',
      hint: '由右向左數數位：個、十、百、千、萬、十萬、百萬。找出百萬位數字和萬位數字後相減。',
      explanation: '在 49 720 318 中，百萬位數字是 9，萬位數字是 2，相差 9 − 2 = 7。'
    }),
    numQ({
      id: 2, world: 1, topic: '除法應用（進一法）',
      zh: '每本工作紙簿最多可釘裝 48 張工作紙（每課 2 張，共 24 課）。現有 168 張已印好的工作紙，最少需要多少本工作紙簿才能把全部工作紙釘裝好？',
      en: 'Each workbook holds at most 48 sheets (2 sheets per lesson, 24 lessons). There are 168 printed sheets. At least how many workbooks are needed to bind all sheets?',
      expected: 4, requireInteger: true, placeholder: '輸入最少本數', unit: '本', answerDisplay: '4 本',
      wrongChecks: [{ val: 3, feedback: '3 本只可裝 48 × 3 = 144 張紙，餘下的 24 張也需要 1 本（進一法）！' }, { val: 3.5, feedback: '本數必須是整數，餘下的紙也要多釘 1 本喔！' }],
      hint: '計算 168 ÷ 48 = 3 餘 24，餘下的工作紙雖然不足一本，但也需要再用多 1 本！',
      explanation: '168 ÷ 48 = 3（本）……24（張），餘下的 24 張紙仍需 1 本工作紙簿，所以最少需要 3 + 1 = 4 本。'
    }),
    numQ({
      id: 3, world: 1, topic: '表格與乘法應用',
      zh: '根據上表「開心數學雜誌」收費表，26 位同學中有一半人每人訂閱了共 52 個月並享有特價每月 $25。這批訂閱的同學共須付多少？',
      en: 'According to the table above, half of 26 students each subscribed for a total of 52 months at the special rate of $25/month. How much did these subscribing students pay in total?',
      svgId: 'p2_q3',
      expected: 16900, placeholder: '輸入總金額', unit: '元 ($)', answerDisplay: '$16 900',
      hint: '26 位同學的一半是 13 人！每人訂閱 52 個月，每月特價 $25：13 × 52 × 25！',
      explanation: '訂閱人數 = 26 ÷ 2 = 13 人。共須付 = 13 × 52 × 25 = $16 900。'
    }),
    numQ({
      id: 4, world: 1, topic: '公因數',
      zh: '24 和 30 的所有公因數之和是多少？',
      en: 'What is the sum of all the common factors of 24 and 30?',
      expected: 12, requireInteger: true, placeholder: '輸入總和', unit: '', answerDisplay: '12',
      wrongChecks: [{ val: 6, feedback: '6 是最大公因數 (H.C.F.)，還要把全部公因數加起來喔！' }],
      hint: '先找出 24 和 30 的最大公因數 6，再找出 6 的所有因數並相加！',
      explanation: '24 和 30 的最大公因數是 6。6 的因數有 1, 2, 3, 6，即兩數的所有公因數。之和 = 1 + 2 + 3 + 6 = 12。'
    }),
    numQ({
      id: 5, world: 1, topic: '最小公倍數',
      zh: '能同時被 18 和 27 整除的最小數是多少？',
      en: 'What is the smallest number that is divisible by both 18 and 27?',
      expected: 54, requireInteger: true, placeholder: '輸入整數', unit: '', answerDisplay: '54',
      hint: '「能同時被 18 和 27 整除的最小數」即是求 18 和 27 的最小公倍數 (L.C.M.)。',
      explanation: '用短除法求 L.C.M.(18, 27)：9 × 2 × 3 = 54。'
    }),
    numQ({
      id: 6, world: 1, topic: '小數減法',
      zh: '兩瓶各裝有 1 L 的果汁，哥哥喝去其中一瓶的 0.25 L，妹妹喝去另一瓶的 0.4 L，兩瓶果汁共餘多少 L？',
      en: 'There are two 1 L bottles of juice. Brother drinks 0.25 L from one bottle and sister drinks 0.4 L from the other. How many litres of juice are left in total?',
      expected: 1.35, placeholder: '輸入小數', unit: 'L', answerDisplay: '1.35 L',
      wrongChecks: [{ val: 0.65, feedback: '0.65 L 只是兩人喝掉的總量，題目問兩瓶共「餘下」多少喔！' }],
      hint: '兩瓶共有 2 L，減去兩人合共喝掉的果汁份量。',
      explanation: '兩瓶原有 1 + 1 = 2 L。共喝去 0.25 + 0.4 = 0.65 L。共餘 2 − 0.65 = 1.35 L。'
    }),
    mcQ({
      id: 7, world: 2, topic: '分數小數百分數比較',
      zh: '把 2 又 3/7、2.37 和 273% 由小至大排列，下列哪一項是正確的？',
      en: 'Arrange 2 3/7, 2.37 and 273% in ascending order. Which of the following is correct?',
      options: [
        { key: 'A', zh: '2 又 3/7 < 273% < 2.37', en: '2 3/7 < 273% < 2.37' },
        { key: 'B', zh: '2.37 < 2 又 3/7 < 273%', en: '2.37 < 2 3/7 < 273%' },
        { key: 'C', zh: '2 又 3/7 < 2.37 < 273%', en: '2 3/7 < 2.37 < 273%' },
        { key: 'D', zh: '273% < 2.37 < 2 又 3/7', en: '273% < 2.37 < 2 3/7' }
      ],
      correctKey: 'B', answerDisplay: 'B（2.37 < 2 又 3/7 < 273%）',
      hint: '全部轉成小數比較：3/7 ≈ 0.428，273% = 2.73。',
      explanation: '2.37 = 2.37；2 又 3/7 ≈ 2.429；273% = 2.73。由小至大為 2.37 < 2 又 3/7 < 273%。'
    }),
    fracQ({
      id: 8, world: 2, topic: '分數加法與圖形',
      zh: '根據上圖兩個正方形的陰影部分，它們所佔分數之和是多少？',
      en: 'According to the shaded parts of the two squares above, what is the sum of the two fractions?',
      svgId: 'p2_q8',
      exactNum: 95, exactDen: 144, placeholder: '輸入分數，如 95/144', unit: '', answerDisplay: '95/144',
      hint: '左圖共有 16 格、右圖共有 9 格，先寫出兩個分數再通分相加 (16 × 9 = 144)。',
      explanation: '左圖陰影佔 7/16，右圖陰影佔 2/9。之和 = 7/16 + 2/9 = 63/144 + 32/144 = 95/144。'
    }),
    numQ({
      id: 9, world: 2, topic: '量杯讀數',
      zh: '根據上圖量杯的水位刻度，量杯內有多少 L 的水？',
      en: 'According to the scale on the measuring cup above, how many litres of water are in the cup?',
      svgId: 'p2_q9',
      expected: 1.25, placeholder: '輸入小數', unit: 'L', answerDisplay: '1.25 L',
      hint: '從 0 到 1 L 之間分成 2 大格，所以每大格代表 0.5 L！水面在 1 L 以上半格。',
      explanation: '每大格為 1 ÷ 2 = 0.5 L，水面在 1 L 再多半格（0.25 L）的位置，所以是 1.25 L。'
    }),
    numQ({
      id: 10, world: 2, topic: '小數除法應用',
      zh: '現有花生 28 kg，每 0.85 kg 裝成一袋，最多可裝成多少袋？',
      en: 'There are 28 kg of peanuts. Every 0.85 kg is packed into a bag. How many bags can be packed at most?',
      expected: 32, requireInteger: true, placeholder: '輸入袋數（整數）', unit: '袋', answerDisplay: '32 袋',
      hint: '計算 28 ÷ 0.85 = 2800 ÷ 85，餘下不夠一袋的花生要捨去。',
      explanation: '28 ÷ 0.85 = 32.94...，不足一袋不能裝滿，所以最多可裝成 32 袋。'
    }),
    numQ({
      id: 11, world: 2, topic: '百分數與網格圖',
      zh: '上圖中，陰影部分佔全圖的百分之幾？（不用輸入 % 號）',
      en: 'In the figure above, what percentage of the whole figure is shaded?',
      svgId: 'p2_q11',
      expected: 20, placeholder: '輸入百分數數字', unit: '%', answerDisplay: '20%',
      hint: '這是一個 10 × 10 = 100 格的正方形，直接數出陰影共有多少格即可！',
      explanation: '10 × 10 網格共有 100 格，其中陰影部分共有 20 格，即 20/100 = 20%。'
    }),
    numQ({
      id: 12, world: 2, topic: '小數四則運算',
      zh: '一瓶 1.25 L 的牛奶，小明和小華平均分喝後，還餘下 0.5 L。平均每人喝了牛奶多少 L？',
      en: 'A bottle of 1.25 L milk was shared equally between Ming and Wah, leaving 0.5 L. How many litres did each person drink on average?',
      expected: 0.375, placeholder: '輸入小數', unit: 'L', answerDisplay: '0.375 L',
      hint: '先算兩人共喝了多少 (1.25 − 0.5)，再除以 2。',
      explanation: '兩人共喝了 1.25 − 0.5 = 0.75 L。平均每人喝了 0.75 ÷ 2 = 0.375 L。'
    }),
    numQ({
      id: 13, world: 3, topic: '質量與單位換算',
      zh: '6 包糖果每包重 630 g。媽媽把它們平均分裝入 10 個玻璃瓶後，還餘下 80 g。每個玻璃瓶內的糖果重多少 kg？',
      en: '6 packs of candies weigh 630 g each. Mum divides them equally into 10 glass jars, with 80 g left over. What is the weight of the candies in each jar in kg?',
      svgId: 'p2_q13',
      expected: 0.37, placeholder: '輸入小數 (kg)', unit: 'kg', answerDisplay: '0.37 kg',
      wrongChecks: [{ val: 370, feedback: '370 是克 (g)，題目問多少 kg 喔！除以 1000 吧！' }],
      hint: '先算出裝入玻璃瓶的總克數：6 × 630 − 80，除以 10 後記得將 g 換算成 kg！',
      explanation: '糖果總重 = 6 × 630 = 3780 g。裝入瓶的總重 = 3780 − 80 = 3700 g。每瓶重 = 3700 ÷ 10 = 370 g = 0.37 kg。'
    }),
    mcQ({
      id: 14, world: 3, topic: '四邊形性質',
      zh: '以下哪種四邊形「只有一組對邊平行」，而且「有一組鄰邊相等」但四條邊不全部相等？',
      en: 'Which quadrilateral has only one pair of parallel opposite sides and a pair of equal adjacent sides (not all 4 sides equal)?',
      options: [
        { key: 'A', zh: '等腰梯形', en: 'Isosceles trapezium' },
        { key: 'B', zh: '直角梯形', en: 'Right-angled trapezium' },
        { key: 'C', zh: '平行四邊形', en: 'Parallelogram' },
        { key: 'D', zh: '菱形', en: 'Rhombus' }
      ],
      correctKey: 'B', answerDisplay: 'B（直角梯形）',
      hint: '「只有一組對邊平行」一定是梯形！再看看等腰梯形與直角梯形的鄰邊情況。',
      explanation: '平行四邊形與菱形有兩組對邊平行；直角梯形只有一組對邊平行，且直角腰與上底（或下底）可為一組相等的鄰邊。'
    }),
    mcQ({
      id: 15, world: 3, topic: '平面圖形分割',
      zh: '在上圖的五邊形上畫一條直線，不可能分割出以下哪種圖形？',
      en: 'By drawing one straight line across the pentagon above, which of the following shapes CANNOT be formed?',
      svgId: 'p2_q15',
      options: [
        { key: 'A', zh: '直角梯形', en: 'Right-angled trapezium' },
        { key: 'B', zh: '平行四邊形', en: 'Parallelogram' },
        { key: 'C', zh: '等邊三角形', en: 'Equilateral triangle' },
        { key: 'D', zh: '菱形', en: 'Rhombus' }
      ],
      correctKey: 'A', answerDisplay: 'A（直角梯形）',
      hint: '觀察五邊形原本的內角與邊長：如果把其中一角或垂直線切出，哪些平行/直角條件無法滿足？',
      explanation: '原五邊形可藉一條直線分割出平行四邊形、等邊三角形或菱形，但該圖形的對邊與角角度關係無法只用一直線切出直角梯形（A）。'
    }),
    mcQ({
      id: 16, world: 3, topic: '八個方向',
      zh: '根據地圖，宿舍在入口的東方。小強由入口出發，經過攀爬牆，前往樹屋，他走路的方向依次是怎樣的？',
      en: 'On the map, the Hostel is east of the Entrance. John walks from the Entrance via the Climbing Wall to the Treehouse. What are the directions he walks in order?',
      svgId: 'p2_q16',
      options: [
        { key: 'A', zh: '向北，再向西北', en: 'North, then North-West' },
        { key: 'B', zh: '向西南，再向南', en: 'South-West, then South' },
        { key: 'C', zh: '向東南，再向南', en: 'South-East, then South' },
        { key: 'D', zh: '向南，再向東南', en: 'South, then South-East' }
      ],
      correctKey: 'C', answerDisplay: 'C（向東南，再向南）',
      hint: '先利用「宿舍在入口的東方」定出東南西北方向，再依箭頭看入口 → 攀爬牆 → 樹屋的方向！',
      explanation: '因宿舍在入口的東方，攀爬牆在入口的東南方，而樹屋在攀爬牆的正南方，故依次為向東南、再向南。'
    }),
    mcQ({
      id: 17, world: 3, topic: '立體圖形性質',
      zh: '關於長方體的性質，以下哪幾項是正確的？\nI. 有 6 個面　II. 有 8 條稜　III. 有 12 個頂點',
      en: 'Which of the following about a cuboid is/are correct?\nI. 6 faces   II. 8 edges   III. 12 vertices',
      options: [
        { key: 'A', zh: '只有 I', en: 'I only' },
        { key: 'B', zh: '只有 I 和 II', en: 'I and II only' },
        { key: 'C', zh: '只有 II 和 III', en: 'II and III only' },
        { key: 'D', zh: 'I、II 和 III', en: 'I, II and III' }
      ],
      correctKey: 'A', answerDisplay: 'A（只有 I）',
      hint: '想一想長方體實際有多少條稜和多少個頂點（是不是把 8 和 12 調轉了？）。',
      explanation: '長方體有 6 個面、12 條稜和 8 個頂點。所以只有 I 正確（II 和 III 把稜與頂點數對調了）。'
    }),
    mcQ({
      id: 18, world: 3, topic: '立體圖形截面',
      zh: '把一個圓柱體斜切（如圖所示），不可能得出以下哪個截面？',
      en: 'Slicing a cylinder in different ways, which of the following cross-sections is shown / obtained vertically/horizontally correctly? Wait: which cross-section matches horizontal cut of a cylinder?',
      svgId: 'p2_q18',
      options: [
        { key: 'A', zh: '選項 A', en: 'Option A', svgOpt: 'p2_q18A' },
        { key: 'B', zh: '選項 B', en: 'Option B', svgOpt: 'p2_q18B' },
        { key: 'C', zh: '選項 C', en: 'Option C', svgOpt: 'p2_q18C' },
        { key: 'D', zh: '選項 D', en: 'Option D', svgOpt: 'p2_q18D' }
      ],
      correctKey: 'B', answerDisplay: 'B（圓形）',
      hint: '平行於圓柱底面橫切過去，看到的截面是甚麼形狀？',
      explanation: '沿平行底面的方向切開圓柱，截面是與底面相同的圓形（B）。'
    }),
    numQ({
      id: 19, world: 4, topic: '圓的半徑與直徑',
      zh: '上圖中，小圓的圓心是 Q，半徑是 4 cm；大圓的圓心是 R。直線 PQS 經過兩個圓的圓心，求 QS 的長度。',
      en: 'In the figure, Q is the centre of the small circle with radius 4 cm, and R is the centre of the large circle. The straight line PQS passes through both centres. Find the length of QS.',
      svgId: 'p2_q19',
      expected: 12, placeholder: '輸入長度', unit: 'cm', answerDisplay: '12 cm',
      hint: 'Q 在小圓心，從 P 到 Q 是 4 cm，從 Q 到 R 是 4 cm，R 是大圓心，所以大圓半徑是 8 cm！',
      explanation: '小圓半徑 PQ = QR = 4 cm。大圓以 R 為圓心、經過 P 點，故大圓半徑 PR = RS = 4 + 4 = 8 cm。因此 QS = QR + RS = 4 + 8 = 12 cm。'
    }),
    numQ({
      id: 20, world: 4, topic: '正方形與圓半徑',
      zh: '把一張周界是 36 cm 的正方形紙張剪出 4 個大小相同的最大圓形，每個圓形的最大半徑是多少 cm？',
      en: '4 identical largest circles are cut out from a square paper with perimeter 36 cm. What is the maximum radius of each circle in cm?',
      expected: 2.25, placeholder: '輸入半徑 (cm)', unit: 'cm', answerDisplay: '2.25 cm',
      wrongChecks: [{ val: 4.5, feedback: '4.5 cm 是每個圓的「直徑」，題目問的是「半徑」喔！再除以 2！' }],
      hint: '先用 36 ÷ 4 找出正方形邊長，排成 2 × 2 個圓時，每行有 2 個圓的直徑！',
      explanation: '正方形邊長 = 36 ÷ 4 = 9 cm。剪出 4 個相等圓（2 × 2 排列），每個圓直徑 = 9 ÷ 2 = 4.5 cm，故半徑 = 4.5 ÷ 2 = 2.25 cm。'
    }),
    numQ({
      id: 21, world: 4, topic: '梯形與平行四邊形面積',
      zh: '根據上圖方格紙（每格邊長 1 cm），梯形 M 和平行四邊形 N 的面積相差多少？',
      en: 'Based on the 1 cm square grid above, what is the difference in area between trapezium M and parallelogram N?',
      svgId: 'p2_q21',
      expected: 2, placeholder: '輸入面積相差', unit: 'cm²', answerDisplay: '2 cm²',
      hint: '數清楚方格：M 上底 1.5、下底 3.5、高 4；N 底 2、高 4。',
      explanation: 'M 面積 = (1.5 + 3.5) × 4 ÷ 2 = 10 cm²；N 面積 = 2 × 4 = 8 cm²。兩者相差 10 − 8 = 2 cm²。'
    }),
    numQ({
      id: 22, world: 4, topic: '正方形對角線與面積',
      zh: '在正方形 ABCD 中，兩條對角線相交於 O 點。已知 OB = 6 cm，正方形 ABCD 的面積是多少？',
      en: 'In square ABCD, the two diagonals intersect at O. Given OB = 6 cm, what is the area of square ABCD?',
      svgId: 'p2_q22',
      expected: 72, placeholder: '輸入面積', unit: 'cm²', answerDisplay: '72 cm²',
      hint: '正方形兩條對角線互相垂直平分！所以正方形由 4 個底和高都是 6 cm 的直角三角形組成！',
      explanation: '正方形對角線長 = 6 × 2 = 12 cm。面積 = (12 × 12) ÷ 2 = 72 cm²（或 4 個直角三角形面積：4 × (6 × 6 ÷ 2) = 72 cm²）。'
    }),
    numQ({
      id: 23, world: 4, topic: '正方體摺紙圖樣與體積',
      zh: '一個正方體摺紙圖樣的總面積是 600 cm²，這個正方體的體積是多少？',
      en: 'The total area of the net of a cube is 600 cm². What is the volume of this cube?',
      expected: 1000, placeholder: '輸入體積', unit: 'cm³', answerDisplay: '1000 cm³',
      hint: '正方體有 6 個相等的正方形面！先算每個面的面積 600 ÷ 6 = 100 cm²，再找出邊長。',
      explanation: '每個正方形面的面積 = 600 ÷ 6 = 100 cm²，因此邊長 = 10 cm。正方體體積 = 10 × 10 × 10 = 1000 cm³。'
    }),
    numQ({
      id: 24, world: 4, topic: '砌積木最小正方體',
      zh: '上圖是一個長 6 cm、闊 4 cm、高 1 cm 的長方體積木。最少要用多少塊這積木才能砌出一個正方體？請問砌成的最小正方體體積是多少？',
      en: 'A wooden cuboid measures 6 cm × 4 cm × 1 cm. Using these cuboids, what is the volume of the smallest cube that can be formed?',
      svgId: 'p2_q24',
      expected: 1728, placeholder: '輸入體積', unit: 'cm³', answerDisplay: '1728 cm³',
      hint: '最小正方體的邊長必須是 6、4 和 1 的最小公倍數 (L.C.M.)，即 12 cm！',
      explanation: '6、4 和 1 的 L.C.M. 是 12，所以最小正方體邊長為 12 cm。體積 = 12 × 12 × 12 = 1728 cm³。'
    }),
    numQ({
      id: 25, world: 5, topic: '梯形周界',
      zh: '上圖等腰梯形的上底是 4 cm，高是 8 cm，斜邊長 10 cm，整個梯形的面積是 80 cm²，求它的周界。',
      en: 'The area of the above isosceles trapezium is 80 cm², with top base 4 cm, height 8 cm and slant side 10 cm. Find its perimeter.',
      svgId: 'p2_q25',
      expected: 40, placeholder: '輸入周界', unit: 'cm', answerDisplay: '40 cm',
      hint: '先用面積公式反求下底：(4 + 下底) × 8 ÷ 2 = 80，算出下底後把四條邊相加！',
      explanation: '下底 = 80 × 2 ÷ 8 − 4 = 16 cm。因為是等腰梯形，兩條斜邊都是 10 cm，周界 = 4 + 16 + 10 + 10 = 40 cm。'
    }),
    numQ({
      id: 26, world: 5, topic: '長方體體積',
      zh: '一個正方形底的長方體，底面積是 16 cm²，高是長的 2 倍，它的體積是多少？',
      en: 'A cuboid has a square base with an area of 16 cm². Its height is twice its length. What is its volume?',
      expected: 128, placeholder: '輸入體積', unit: 'cm³', answerDisplay: '128 cm³',
      hint: '正方形底面積是 16 cm²，所以底邊長是 4 cm，高則是 4 × 2 = 8 cm！',
      explanation: '正方形底邊長 = 4 cm（4 × 4 = 16）。高 = 4 × 2 = 8 cm。體積 = 底面積 × 高 = 16 × 8 = 128 cm³。'
    }),
    numQ({
      id: 27, world: 5, topic: '棒形圖與平均數',
      zh: '根據上圖小明上半年的儲蓄棒形圖，他這 6 個月平均每月儲蓄多少？',
      en: 'According to the horizontal bar chart of Ming’s savings from Jan to Jun above, what was his average monthly savings?',
      svgId: 'p2_q27',
      expected: 650, placeholder: '輸入平均金額', unit: '元 ($)', answerDisplay: '$650',
      hint: '把 1 月至 6 月的儲蓄（500, 850, 600, 350, 700, 900）全部加起來，再除以 6。',
      explanation: '總儲蓄 = 500 + 850 + 600 + 350 + 700 + 900 = $3900。平均每月 = 3900 ÷ 6 = $650。'
    }),
    mcQ({
      id: 28, world: 5, topic: '複合棒形圖分析',
      zh: '右圖顯示星期一至五咖啡（每杯 $38）和奶茶（每杯 $26）的銷量。這間飲品店在哪一天的咖啡與奶茶總營業額最高？',
      en: 'The compound bar chart shows sales of coffee ($38/cup) and milk tea ($26/cup) from Monday to Friday. On which day was the total revenue highest?',
      svgId: 'p2_q28',
      options: [
        { key: 'A', zh: '星期一', en: 'Monday' },
        { key: 'B', zh: '星期三', en: 'Wednesday' },
        { key: 'C', zh: '星期四', en: 'Thursday' },
        { key: 'D', zh: '星期五', en: 'Friday' }
      ],
      correctKey: 'C', answerDisplay: 'C（星期四）',
      hint: '分別計出星期一、三、四、五的（咖啡杯數 × 38 + 奶茶杯數 × 26）比較即可！',
      explanation: '星期四咖啡與奶茶銷量總和及高價咖啡杯數最突出，計算總營業額最高，因此選 C（星期四）。'
    }),
    numQ({
      id: 29, world: 5, topic: '簡易方程',
      zh: '如果 3B + 6 = 42，那麼 B/3 = ?',
      en: 'If 3B + 6 = 42, then B/3 = ?',
      expected: 4, placeholder: '輸入數值', unit: '', answerDisplay: '4',
      wrongChecks: [{ val: 12, feedback: 'B = 12 是對的！不過題目問的是 B/3，再除以 3 喔！' }],
      hint: '先從 3B + 6 = 42 求出 B = 12，再計算 B ÷ 3。',
      explanation: '3B = 42 − 6 = 36 ⇒ B = 12。所以 B/3 = 12 ÷ 3 = 4。'
    }),
    algQ({
      id: 30, world: 5, topic: '代數式表示法',
      zh: '游泳班有 36 人，其中男性有 n 人。有 1/3 的男性會參加游泳比賽，女性參賽者比男性參賽者多 3 人，女性參賽者有多少人？（用最簡代數式表示）',
      en: 'There are 36 members in a swimming class, of whom n are male. 1/3 of the males join a race, and there are 3 more female participants than male participants. How many female participants are there? (in terms of n)',
      placeholder: '例：n/3+3', unit: '人', answerDisplay: 'n/3 + 3',
      patterns: [/^n\/3\+3$/i, /^\(n\/3\)\+3$/i, /^3\+n\/3$/i, /^n÷3\+3$/i, /^1\/3n\+3$/i, /^3\+1\/3n$/i],
      hint: '男性參賽者有 n/3 人，女性參賽者比這個數多 3 人（注意 36 只是干擾資料！）。',
      explanation: '男性參賽者人數 = n/3，女性參賽者比男性多 3 人，所以女性參賽者有 n/3 + 3 人。'
    })
  ];

  const QUESTIONS_P3 = [
    numQ({
      id: 1, world: 1, topic: '位值倍數',
      zh: '在「24 081」這個數中，數字「4」表示的值是數字「8」表示的值的多少倍？',
      en: 'In 24 081, how many times is the value represented by the digit "4" of that represented by the digit "8"?',
      expected: 50, requireInteger: true, placeholder: '輸入倍數', unit: '倍', answerDisplay: '50 倍',
      hint: '「4」在千位表示 4000，「8」在十位表示 80，用除法 4000 ÷ 80！',
      explanation: '4 表示 4000，8 表示 80。4000 ÷ 80 = 50，所以是 50 倍。'
    }),
    mcQ({
      id: 2, world: 1, topic: '整除性判斷',
      zh: 'P 可被 4 整除，Q 可被 5 整除（P、Q 為正整數）。下列哪幾項一定可被 10 整除？\nI. P × Q　II. P + Q　III. 6 × Q',
      en: 'P is divisible by 4 and Q is divisible by 5. Which of the following must be divisible by 10?\nI. P × Q   II. P + Q   III. 6 × Q',
      options: [
        { key: 'A', zh: '只有 I 和 II', en: 'I and II only' },
        { key: 'B', zh: '只有 I 和 III', en: 'I and III only' },
        { key: 'C', zh: '只有 II 和 III', en: 'II and III only' },
        { key: 'D', zh: 'I、II 和 III', en: 'I, II and III' }
      ],
      correctKey: 'B', answerDisplay: 'B（只有 I 和 III）',
      hint: '被 10 整除必須同時有因數 2（偶數）和因數 5！試代 P = 4、Q = 5 檢驗。',
      explanation: 'I: P 含因數 2、Q 含因數 5，所以 P × Q 含因數 10；II: 如 P = 4, Q = 5 時 P + Q = 9 不能被 10 整除；III: 6 含因數 2、Q 含因數 5，所以 6 × Q 必能被 10 整除。選 B。'
    }),
    numQ({
      id: 3, world: 1, topic: 'HCF 與 LCM 關係',
      zh: '兩個數的最大公因數 (H.C.F.) 是 8，最小公倍數 (L.C.M.) 是 240。已知其中一個數是 40，另一個數是多少？',
      en: 'The H.C.F. of two numbers is 8 and their L.C.M. is 240. If one of the numbers is 40, what is the other number?',
      expected: 48, requireInteger: true, placeholder: '輸入整數', unit: '', answerDisplay: '48',
      hint: '記住黃金公式：兩數之積 = H.C.F. × L.C.M.！',
      explanation: '另一數 = (H.C.F. × L.C.M.) ÷ 已知數 = (8 × 240) ÷ 40 = 48。'
    }),
    numQ({
      id: 4, world: 1, topic: '四則應用題',
      zh: '8 位同學合夥購買禮物，最初每人付了 $104。後來店員減價並退回 $48 給他們平分，平均每位同學實際付款多少？',
      en: '8 classmates shared the cost of a gift and each paid $104 at first. Later a discount was given and $48 was refunded equally. How much did each classmate actually pay?',
      expected: 98, placeholder: '輸入金額', unit: '元 ($)', answerDisplay: '$98',
      hint: '每人退回 $48 ÷ 8 = $6，用原本付的 $104 減去 $6。',
      explanation: '每人退回 = 48 ÷ 8 = $6。實際每人付款 = 104 − 6 = $98。'
    }),
    mcQ({
      id: 5, world: 1, topic: '乘法巧算等式',
      zh: '以下哪一道算式的結果與「125 × 48」相等？',
      en: 'Which of the following expressions has the same value as "125 × 48"?',
      options: [
        { key: 'A', zh: '250 × 8', en: '250 × 8' },
        { key: 'B', zh: '500 × 8', en: '500 × 8' },
        { key: 'C', zh: '500 × 6', en: '500 × 6' },
        { key: 'D', zh: '1000 × 6', en: '1000 × 6' }
      ],
      correctKey: 'D', answerDisplay: 'D（1000 × 6）',
      hint: '把 48 拆成 8 × 6，先計 125 × 8 = 1000！',
      explanation: '125 × 48 = 125 × (8 × 6) = (125 × 8) × 6 = 1000 × 6 = 6000。'
    }),
    numQ({
      id: 6, world: 1, topic: '時間與收費表',
      zh: '根據上圖停車場收費表，爸爸於上午 10:35 泊車，下午 1:42 離開，他須付泊車費多少？',
      en: 'According to the car park fee table above, Dad parked from 10:35 a.m. to 1:42 p.m. How much parking fee must he pay?',
      svgId: 'p3_q6',
      expected: 51, placeholder: '輸入金額', unit: '元 ($)', answerDisplay: '$51',
      hint: '10:35 到 1:42 共 3 小時 7 分鐘：首 1 小時 $16，之後 2 小時 7 分鐘要算作 5 個「半小時」（不足半小時亦作半小時計）！',
      explanation: '泊車時間 3 小時 7 分鐘。首小時 $16；餘下 2 小時 7 分鐘當作 5 個半小時，收費 5 × $7 = $35。總費 = 16 + 35 = $51。'
    }),
    numQ({
      id: 7, world: 2, topic: '小數乘法與加法',
      zh: '3 枝原子筆售 $7.8，一本書的價錢是一枝原子筆的 8 倍。小明買了一本書和 3 枝原子筆，共須付多少？',
      en: '3 pens cost $7.8. A book costs 8 times as much as 1 pen. Ming buys 1 book and 3 pens. How much does he pay in total?',
      expected: 28.6, placeholder: '輸入金額', unit: '元 ($)', answerDisplay: '$28.6',
      hint: '先求出 1 枝筆價錢：$7.8 ÷ 3 = $2.6，再算書的價錢 2.6 × 8，最後加 3 枝筆的 $7.8！',
      explanation: '每枝筆 = 7.8 ÷ 3 = $2.6；一本書 = 2.6 × 8 = $20.8。共付 = 20.8 + 7.8 = $28.6。'
    }),
    numQ({
      id: 8, world: 2, topic: '分數加減應用',
      zh: '小媚有麵粉 10 又 1/4 kg，比小雅少 5 又 1/2 kg。兩人共有麵粉多少 kg？',
      en: 'May has 10 1/4 kg of flour, which is 5 1/2 kg less than Kelly. How many kg of flour do they have in total?',
      expected: 26, placeholder: '輸入重量 (kg)', unit: 'kg', answerDisplay: '26 kg',
      hint: '「小媚比小雅少」即小雅比小媚多！先計出小雅有 10 又 1/4 + 5 又 1/2 = 15 又 3/4 kg，再把兩人相加。',
      explanation: '小雅有 10 1/4 + 5 1/2 = 15 3/4 kg。兩人共有 = 10 1/4 + 15 3/4 = 26 kg。'
    }),
    numQ({
      id: 9, world: 2, topic: '百分數與圖形',
      zh: '上圖大三角形被等分成 8 個小三角形，白色部分佔全圖的百分之幾？',
      en: 'The large triangle above is divided into 8 equal small triangles. What percentage of the whole figure is white?',
      svgId: 'p3_q9',
      expected: 37.5, placeholder: '輸入百分數數字', unit: '%', answerDisplay: '37.5%',
      hint: '題目問「白色部分」不是陰影部分喔！數出白色三角形佔 8 個中的幾個，再化為百分數。',
      explanation: '8 個小三角形中有 3 個白色，佔 3/8 = 0.375 = 37.5%。'
    }),
    fracQ({
      id: 10, world: 2, topic: '分數除法應用',
      zh: '一部電玩機每小時消耗電量 2 又 4/5 度。現有 7 又 1/2 度電，最長可遊玩多少小時？（以最簡分數作答）',
      en: 'A game console uses 2 4/5 units of electricity per hour. With 7 1/2 units available, at most how many hours can it be played? (Answer as a simplified fraction)',
      exactNum: 75, exactDen: 28, placeholder: '例：2 19/28 或 75/28', unit: '小時', answerDisplay: '2 又 19/28 小時',
      hint: '全部轉為假分數後做除法：7 又 1/2 ÷ 2 又 4/5 = (15/2) ÷ (14/5)。',
      explanation: '7 1/2 ÷ 2 4/5 = (15/2) × (5/14) = 75/28 = 2 又 19/28 小時。'
    }),
    fracQ({
      id: 11, world: 2, topic: '分數四則應用',
      zh: '縫製一打枕頭套，每個需用布 5/8 m，縫好後還餘布料 5/12 m。這塊布原來長多少 m？（以最簡分數作答）',
      en: 'To sew a dozen pillowcases, each takes 5/8 m of cloth, and 5/12 m is left afterwards. How long was the cloth originally in m?',
      exactNum: 95, exactDen: 12, placeholder: '例：7 11/12', unit: 'm', answerDisplay: '7 又 11/12 m',
      hint: '一打 = 12 個！先計 12 × 5/8 = 15/2 m，再加上餘下的 5/12 m。',
      explanation: '12 個需用布 = 12 × 5/8 = 15/2 = 7 1/2 m。原長 = 7 1/2 + 5/12 = 7 6/12 + 5/12 = 7 又 11/12 m。'
    }),
    numQ({
      id: 12, world: 2, topic: '百分數應用題',
      zh: '五年級共有 120 位學生，其中 35% 步行上學，餘下學生的一半乘搭校車，有多少位學生乘搭校車？',
      en: 'There are 120 P5 students. 35% walk to school, and half of the remaining students take the school bus. How many students take the school bus?',
      expected: 39, requireInteger: true, placeholder: '輸入人數', unit: '人', answerDisplay: '39 人',
      hint: '先算餘下沒步行的百分比：1 − 35% = 65%，再取其一半 65% ÷ 2 = 32.5%，乘以 120！',
      explanation: '餘下學生佔 100% − 35% = 65%，人數為 120 × 65% = 78 人。搭校車 = 78 ÷ 2 = 39 人。'
    }),
    numQ({
      id: 13, world: 3, topic: '百分增加與小數',
      zh: '上圖火龍果原價每公斤 $112，今天售價上升了 20%。媽媽買了 0.5 kg 火龍果，須付多少？',
      en: 'Dragon fruits originally cost $112 per kg. Today the price increased by 20%. Mum buys 0.5 kg. How much must she pay?',
      svgId: 'p3_q13',
      expected: 67.2, placeholder: '輸入金額', unit: '元 ($)', answerDisplay: '$67.2',
      hint: '新售價每公斤 = 112 × (1 + 20%) = $134.4，買 0.5 kg 即一半價錢！',
      explanation: '加價後每公斤售 112 × 1.2 = $134.4，買 0.5 kg 須付 134.4 × 0.5 = $67.2。'
    }),
    mcQ({
      id: 14, world: 3, topic: '分數小數百分數比較',
      zh: '以下哪一個數的值最小？',
      en: 'Which of the following numbers has the smallest value?',
      options: [
        { key: 'A', zh: '5/7', en: '5/7' },
        { key: 'B', zh: '7/5', en: '7/5' },
        { key: 'C', zh: '75%', en: '75%' },
        { key: 'D', zh: '1.57', en: '1.57' }
      ],
      correctKey: 'A', answerDisplay: 'A（5/7）',
      hint: '7/5 和 1.57 都大於 1；把 5/7（約 0.714）和 75%（0.75）比較！',
      explanation: '5/7 ≈ 0.714，75% = 0.75，7/5 = 1.4，1.57 = 1.57，最小是 5/7 (A)。'
    }),
    numQ({
      id: 15, world: 3, topic: '小數四則應用',
      zh: '媽媽有 8.6 kg 糖，平均分成 5 份。媽媽留下 2 份自用，其餘全部給姐姐。姐姐用了其中的 1.15 kg 做蛋糕，她還餘下糖多少 kg？',
      en: 'Mum divides 8.6 kg of sugar into 5 equal portions. She keeps 2 portions and gives the rest to sister. Sister uses 1.15 kg to bake a cake. How much sugar does sister have left?',
      expected: 4.01, placeholder: '輸入重量 (kg)', unit: 'kg', answerDisplay: '4.01 kg',
      hint: '先算給姐姐的 3 份共重多少：8.6 ÷ 5 × 3 = 5.16 kg，再減去用掉的 1.15 kg。',
      explanation: '每份重 8.6 ÷ 5 = 1.72 kg。姐姐分得 3 份 = 1.72 × 3 = 5.16 kg。餘下 = 5.16 − 1.15 = 4.01 kg。'
    }),
    mcQ({
      id: 16, world: 3, topic: '方向與定位',
      zh: '在地圖上，山頂在涼亭的東方。如果涼亭在同學們的西北方，那麼同學們在以下哪一個位置？',
      en: 'On the map, the Hilltop is east of the Pavilion. If the Pavilion is north-west of the students, where are the students located?',
      svgId: 'p3_q16',
      options: [
        { key: 'A', zh: 'P 點', en: 'Point P' },
        { key: 'B', zh: 'Q 點', en: 'Point Q' },
        { key: 'C', zh: 'R 點', en: 'Point R' },
        { key: 'D', zh: 'S 點', en: 'Point S' }
      ],
      correctKey: 'D', answerDisplay: 'D（S 點）',
      hint: '「涼亭在同學的西北方」即是「同學在涼亭的東南方」！先由山頂和涼亭找出東南西北吧！',
      explanation: '山頂在涼亭東方，因此地圖向右為東、向上為北。涼亭在同學的西北方，即同學位於涼亭的東南方，即 S 點 (D)。'
    }),
    mcQ({
      id: 17, world: 3, topic: '正方體摺紙圖樣',
      zh: '把上圖的正方體摺紙圖樣摺成正方體。如果數字「4」在頂面，那麼底面的數字是什麼？',
      en: 'Fold the above net into a cube. If "4" is on the top face, what number is on the bottom face?',
      svgId: 'p3_q17',
      options: [
        { key: 'A', zh: '1', en: '1' },
        { key: 'B', zh: '2', en: '2' },
        { key: 'C', zh: '3', en: '3' },
        { key: 'D', zh: '6', en: '6' }
      ],
      correctKey: 'A', answerDisplay: 'A（1）',
      hint: '在同一行（4–5–1–6）中，隔一個面的兩個面互相相對！',
      explanation: '4、5、1、6 連成一排，摺起來時隔一格的面相對：4 對 1，5 對 6，2 對 3。所以 4 在頂，底面是 1。'
    }),
    numQ({
      id: 18, world: 3, topic: '圓的幾何性質',
      zh: '三個大小相同的圓心分別為 P、Q、R。直線總長 26 cm，PQ = 12 cm，QR = 8 cm（圓 R 內接及重疊關係如圖）。每個圓的直徑是多少 cm？',
      en: 'Three identical circles have centres P, Q and R. The total length of the line segment is 26 cm, with PQ = 12 cm and QR = 8 cm. What is the diameter of each circle?',
      svgId: 'p3_q18',
      expected: 6, placeholder: '輸入直徑 (cm)', unit: 'cm', answerDisplay: '6 cm',
      hint: '直線從最左邊界經過 P、Q、R 到最右邊界：總長 = P左半徑 + PQ + QR + R右半徑 = 直徑 + 12 + 8！',
      explanation: '兩個半徑等於一個直徑：總長 26 cm = 1 個直徑 + PQ(12) + QR(8)，所以直徑 = 26 − 12 − 8 = 6 cm。'
    }),
    mcQ({
      id: 19, world: 4, topic: '四邊形變形性質',
      zh: '用四條幾何膠條拼成一個長方形，然後將它拉斜變成不同的四邊形，這些四邊形都必定有以下哪項性質？',
      en: 'A rectangle made with four geo-strips is pushed sideways into different quadrilaterals. Which property MUST all these quadrilaterals have?',
      svgId: 'p3_q19',
      options: [
        { key: 'A', zh: '有 4 個銳角', en: '4 acute angles' },
        { key: 'B', zh: '4 個角相等', en: '4 equal angles' },
        { key: 'C', zh: '4 條邊相等', en: '4 equal sides' },
        { key: 'D', zh: '兩組對邊分別相等', en: 'Two pairs of opposite sides are equal' }
      ],
      correctKey: 'D', answerDisplay: 'D（兩組對邊分別相等）',
      hint: '拉斜時角會改變，但原本四條膠條的長度有沒有變？',
      explanation: '長方形兩組對邊原本相等，拉斜成平行四邊形時邊長不變，所以兩組對邊必定仍然分別相等 (D)。'
    }),
    mcQ({
      id: 20, world: 4, topic: '立體製作（膠棒與膠珠）',
      zh: '用 6 枝相同的膠棒和 6 粒膠珠，可以砌出以下哪個（或哪些）立體圖形？\nI. 三角錐體　II. 四角錐體　III. 長方體',
      en: 'Using 6 identical sticks and 6 clay balls, which 3D shape(s) can be made?\nI. Triangular pyramid   II. Quadrilateral pyramid   III. Cuboid',
      options: [
        { key: 'A', zh: '只有 I', en: 'I only' },
        { key: 'B', zh: '只有 I 和 II', en: 'I and II only' },
        { key: 'C', zh: '只有 II 和 III', en: 'II and III only' },
        { key: 'D', zh: 'I、II 和 III', en: 'I, II and III' }
      ],
      correctKey: 'A', answerDisplay: 'A（只有 I）',
      hint: '數一數稜（膠棒）的數目：三角錐體有 6 條稜（只需 4 粒膠珠，6 粒足夠有餘！）；四角錐體需要多少條稜？',
      explanation: '三角錐體需要 6 條稜和 4 個頂點（6 枝棒和 6 粒珠足夠砌出）。四角錐體需 8 條稜，長方體需 12 條稜，膠棒不足。故只有 I。'
    }),
    numQ({
      id: 21, world: 4, topic: '複合圖形周界',
      zh: '一張邊長 14 cm 的大正方形紙，在右方剪去一個邊長 8 cm 的正方形小缺口（如圖），餘下陰影圖形的周界是多少？',
      en: 'A square cutout of side 8 cm is removed from the right side of a 14 cm square paper as shown. What is the perimeter of the remaining shaded shape?',
      svgId: 'p3_q21',
      expected: 72, placeholder: '輸入周界', unit: 'cm', answerDisplay: '72 cm',
      hint: '在邊上凹進去剪一個正方形，垂直的那條邊可推回原正方形右邊，水平又多出兩條 8 cm 的橫邊！',
      explanation: '原正方形周界 14 × 4 = 56 cm，凹進去後垂直邊剛好補回右邊，而額外多了上下兩條 8 cm 橫邊：56 + 8 + 8 = 72 cm。'
    }),
    numQ({
      id: 22, world: 4, topic: '陰影三角形面積',
      zh: '上圖由兩個並排的正方形組成，總底邊長 26 cm，左邊較大正方形邊長 16 cm。求陰影三角形的面積。',
      en: 'The figure consists of two squares side by side. The total base is 26 cm and the larger left square has side 16 cm. Find the area of the shaded triangle.',
      svgId: 'p3_q22',
      expected: 80, placeholder: '輸入面積', unit: 'cm²', answerDisplay: '80 cm²',
      hint: '小正方形邊長 = 26 − 16 = 10 cm，這也是陰影三角形的底！而三角形的高就是大正方形的邊長 16 cm！',
      explanation: '小正方形邊長 = 26 − 16 = 10 cm。陰影三角形的底 = 10 cm，高 = 16 cm。面積 = 10 × 16 ÷ 2 = 80 cm²。'
    }),
    numQ({
      id: 23, world: 4, topic: '正方體體積與填滿',
      zh: '一個正方體膠盒的容量是 1 L（1000 cm³），已放了 100 粒邊長 2 cm 的小正方體積木，還須放進多少粒這積木才能填滿整個膠盒？',
      en: 'A cubic box has a capacity of 1 L (1000 cm³). 100 small cubes of side 2 cm are already inside. How many more small cubes are needed to fill the box?',
      svgId: 'p3_q23',
      expected: 25, requireInteger: true, placeholder: '輸入粒數', unit: '粒', answerDisplay: '25 粒',
      hint: '先算每粒小正方體積木的體積：2 × 2 × 2 = 8 cm³！1000 cm³ 總共可放多少粒？',
      explanation: '膠盒邊長 10 cm（每行可放 10 ÷ 2 = 5 粒），共可放 5 × 5 × 5 = 125 粒（或 1000 ÷ 8 = 125 粒）。還須放進 125 − 100 = 25 粒。'
    }),
    numQ({
      id: 24, world: 4, topic: '排水法求體積',
      zh: '一個容量為 4 L 的水缸裝滿了 3/4 缸水。把一個金屬球完全浸入水中後，溢出了 250 mL 的水。金屬球的體積是多少 cm³？',
      en: 'A 4 L fish tank is 3/4 filled with water. When a metal ball is fully submerged, 250 mL of water overflows. What is the volume of the metal ball in cm³?',
      expected: 1250, placeholder: '輸入體積 (cm³)', unit: 'cm³', answerDisplay: '1250 cm³',
      hint: '金屬球排開的水 = 補滿水缸剩餘的 1/4 空間 (1 L = 1000 mL) + 溢出的 250 mL！',
      explanation: '未滿的空間 = 4 L × (1 − 3/4) = 1 L = 1000 cm³。金屬球體積 = 1000 + 250 = 1250 cm³。'
    }),
    numQ({
      id: 25, world: 5, topic: '圓形組合圖形周界',
      zh: '上圖由一個邊長 30 cm 的正方形及四個相同的四分之三圓（半徑 15 cm）組成。求整幅圖的周界。（取 π = 3.14）',
      en: 'The figure consists of a 30 cm square and four identical three-quarter circles (radius 15 cm). Find the perimeter of the whole figure. (Take π = 3.14)',
      svgId: 'p3_q25',
      expected: 282.6, tol: 0.05, placeholder: '輸入周界 (cm)', unit: 'cm', answerDisplay: '282.6 cm',
      hint: '4 個四分之三圓合起來剛好是 3 個完整的圓周！（直徑都是 30 cm！）',
      explanation: '每個圓直徑 = 30 cm，4 × (3/4) = 3 個完整圓周。周界 = 3 × 30 × 3.14 = 282.6 cm。'
    }),
    numQ({
      id: 26, world: 5, topic: '圓面積與等分',
      zh: '一個直徑 28 cm 的圓形薄餅平均分成 8 等份，每份薄餅的面積是多少 cm²？（取 π = 22/7）',
      en: 'A circular pizza of diameter 28 cm is divided into 8 equal slices. What is the area of each slice in cm²? (Take π = 22/7)',
      expected: 77, placeholder: '輸入面積 (cm²)', unit: 'cm²', answerDisplay: '77 cm²',
      hint: '先算半徑 = 28 ÷ 2 = 14 cm，整個圓面積 = (22/7) × 14 × 14 = 616 cm²，再除以 8！',
      explanation: '半徑 = 14 cm。全個面積 = (22/7) × 14 × 14 = 616 cm²。每份面積 = 616 ÷ 8 = 77 cm²。'
    }),
    mcQ({
      id: 27, world: 5, topic: '複合棒形圖讀數',
      zh: '根據上圖 1 月至 6 月的「收入與支出」複合棒形圖，哪兩個月份的儲蓄金額（收入 − 支出）相同？',
      en: 'According to the compound bar chart of Income and Expenditure from Jan to Jun above, which two months had the same savings (Income − Expenditure)?',
      svgId: 'p3_q27',
      options: [
        { key: 'A', zh: '一月和五月', en: 'January and May' },
        { key: 'B', zh: '一月和三月', en: 'January and March' },
        { key: 'C', zh: '三月和四月', en: 'March and April' },
        { key: 'D', zh: '四月和五月', en: 'April and May' }
      ],
      correctKey: 'A', answerDisplay: 'A（一月和五月）',
      hint: '把每個月兩條棒的高度相減，看看哪兩個月的差值一樣！',
      explanation: '一月收入與支出差距跟五月完全相同（皆相差 $2000），因此一月和五月的儲蓄金額相同 (A)。'
    }),
    numQ({
      id: 28, world: 5, topic: '平均數應用',
      zh: '合唱團原本有 12 位隊員，平均年齡是 10.5 歲。後來 2 位年齡相同的隊員離隊，餘下 10 位隊員的平均年齡下降了 0.3 歲。離隊的隊員每位多少歲？',
      en: '12 choir members have an average age of 10.5 years. After 2 members of the same age leave, the average age of the remaining 10 drops by 0.3 years. How old is each member who left?',
      expected: 12, placeholder: '輸入歲數', unit: '歲', answerDisplay: '12 歲',
      hint: '原本 12 人總歲數 = 12 × 10.5 = 126；餘下 10 人平均是 10.5 − 0.3 = 10.2 歲，總歲數 = 102！',
      explanation: '原本總年齡 = 12 × 10.5 = 126 歲。餘下 10 人平均 10.2 歲，總年齡 = 102 歲。離隊兩人共 126 − 102 = 24 歲，每人 24 ÷ 2 = 12 歲。'
    }),
    algQ({
      id: 29, world: 5, topic: '代數式應用題',
      zh: '玩具店每件玩具售 $m。凡買滿 8 件減 $10，買滿 16 件減 $20……如此類推。小明買了 48 件玩具，共須付款多少元？（以最簡代數式表示）',
      en: 'Each toy costs $m. Buyers get $10 off for buying 8 toys, $20 off for 16 toys, and so on. Ming buys 48 toys. How much must he pay in dollars? (in terms of m)',
      placeholder: '例：48m-60', unit: '元 ($)', answerDisplay: '48m − 60',
      patterns: [/^48m-60$/i, /^48\*m-60$/i, /^-60\+48m$/i],
      feedbackChecks: [{ re: /^48m-10\*6$/i, feedback: '要把 10 × 6 計出來寫成 60 喔！' }],
      hint: '48 件玩具原本共 $48m；每 8 件減 $10，48 ÷ 8 = 6 個優惠，共減多少？',
      explanation: '48 件原價 $48m，共有 48 ÷ 8 = 6 次折扣，即減 $60，共付 $(48m − 60)。'
    }),
    mcQ({
      id: 30, world: 5, topic: '列方程',
      zh: '三個連續奇數之和是 153，其中最大的奇數是 k。以下哪一道方程可以找出 k 的值？',
      en: 'The sum of three consecutive odd numbers is 153, and the largest one is k. Which equation can find k?',
      options: [
        { key: 'A', zh: '3k = 153', en: '3k = 153' },
        { key: 'B', zh: '3k + 6 = 153', en: '3k + 6 = 153' },
        { key: 'C', zh: '3k − 3 = 153', en: '3k − 3 = 153' },
        { key: 'D', zh: '3k − 6 = 153', en: '3k − 6 = 153' }
      ],
      correctKey: 'D', answerDisplay: 'D（3k − 6 = 153）',
      hint: '連續奇數每個相差 2！最大是 k，前兩個分別是 (k − 2) 和 (k − 4)！',
      explanation: '三個連續奇數分別為 k − 4、k − 2 和 k。相加：(k − 4) + (k − 2) + k = 3k − 6 = 153，選 D。'
    })
  ];

  const QUESTIONS = [
    {
      id: 1,
      world: 1,
      topic: '大數與約數',
      zh: '本年參加學童保健計劃的人數是 256 478 人，把這個人數取約數至十萬位。',
      en: 'The number of students joining the student health service this year is 256 478. Round the number to the nearest hundred thousand.',
      inputType: 'text',
      placeholder: '輸入整數',
      unit: '人',
      answerDisplay: '300 000',
      hint: '十萬位數字是 2，看緊接的萬位數字（5），需不需要進位？',
      explanation: '256 478 的萬位數字是 5，四捨五入進 1 到十萬位，得 300 000。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        if (p && Math.abs(p.value - 300000) < 1e-9 && p.type === 'decimal') {
          return { correct: true };
        }
        return { correct: false };
      }
    },
    {
      id: 2,
      world: 1,
      topic: '因數與倍數',
      zh: 'P 和 Q 是整數。如果 P = 8Q，下列哪一項不一定是正確的？',
      en: 'P and Q are whole numbers. If P = 8Q, which of the following is not always correct?',
      inputType: 'mc',
      options: [
        { key: 'A', zh: 'P 是 8 的倍數', en: 'P is a multiple of 8' },
        { key: 'B', zh: 'Q 是 8 的因數', en: 'Q is a factor of 8' },
        { key: 'C', zh: '8 是 P 的因數', en: '8 is a factor of P' },
        { key: 'D', zh: 'P 是 Q 的倍數', en: 'P is a multiple of Q' }
      ],
      correctKey: 'B',
      answerDisplay: 'B（Q 是 8 的因數）',
      hint: '試代入一個不是 8 的因數的整數給 Q，例如 Q = 3，看看哪一項不成立！',
      explanation: '當 Q = 3 時，P = 8 × 3 = 24，符合 P = 8Q，但 Q (= 3) 並不是 8 的因數，因此 B 不一定正確。',
      validate(raw) {
        return { correct: normalizeText(raw).toUpperCase() === 'B' };
      }
    },
    {
      id: 3,
      world: 1,
      topic: '公倍數與日期',
      zh: '健恒每 6 天到運動場練習跑步，而暐仁則每 4 天到運動場練習跑步。他們於 7 月 21 日在運動場遇上，下次會在哪一天再遇上？',
      en: 'Frankie goes to the stadium to jog every 6 days. Vincent goes every 4 days. They meet on the 21st of July. When will they meet again?',
      inputType: 'date_md',
      placeholder: '例：8月2日',
      unit: '',
      answerDisplay: '8 月 2 日',
      hint: '先求 6 和 4 的最小公倍數 (L.C.M.)，再留意 7 月有 31 天！',
      explanation: '6 和 4 的 L.C.M. 是 12。7 月共有 31 天，7 月 21 日加 12 天：31 − 21 = 10 天（到 7 月 31 日），餘下 2 天即 8 月 2 日。',
      validate(raw) {
        const s = normalizeText(raw).toLowerCase();
        if (/^8\s*月\s*2\s*日?$/.test(s)) return { correct: true };
        if (/^8\s*[\/\-]\s*2$/.test(s)) return { correct: true };
        if (/^(aug|august)\s*2(nd)?$/.test(s) || /^2(nd)?(\s+of)?\s*(aug|august)$/.test(s)) return { correct: true };
        return { correct: false, feedback: '請以「月」和「日」填寫（留意 7 月有 31 日喔！）' };
      }
    },
    {
      id: 4,
      world: 1,
      topic: '四則應用題',
      zh: '4 位同學合資買了一份生日禮物給智宏，每人付了 $100。後來美彤加入，於是購買禮物的款項由 5 人平均分擔。那麼，這 4 位同學每人可取回款項多少？',
      en: '4 classmates bought a birthday present for Edward, and each of them paid $100. After that, Megan also joined them, so the amount was shared by the 5 of them equally. How much money can each of the 4 classmates get back?',
      inputType: 'text',
      placeholder: '輸入金額',
      unit: '元 ($)',
      answerDisplay: '$20',
      hint: '先算禮物總價錢（4 × 100），再除以 5 找出每人實際應付多少。',
      explanation: '禮物總價 = $100 × 4 = $400。5 人平分，每人應付 $400 ÷ 5 = $80。原本每人付了 $100，可取回 $100 − $80 = $20。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 20) < 1e-9) };
      }
    },
    {
      id: 5,
      world: 1,
      topic: '分數比較',
      zh: '下列哪一個圖形，它的陰影部分佔全圖的分數值最小？',
      en: 'Which of the following figures has the smallest fraction of shaded parts?',
      inputType: 'mc',
      options: [
        { key: 'A', zh: '圖 A', en: 'Figure A', svgOpt: 'q5A' },
        { key: 'B', zh: '圖 B', en: 'Figure B', svgOpt: 'q5B' },
        { key: 'C', zh: '圖 C', en: 'Figure C', svgOpt: 'q5C' },
        { key: 'D', zh: '圖 D', en: 'Figure D', svgOpt: 'q5D' }
      ],
      correctKey: 'B',
      answerDisplay: 'B（5/12）',
      hint: '分別數出每個圖形的「陰影格數 / 總等份數」並通分或與 1/2 比較大小！',
      explanation: 'A 佔 4/8 = 1/2，B 佔 5/12，C 佔 9/16 (> 1/2)，D 佔 4/9。把 5/12 和 4/9 通分為 15/36 和 16/36，5/12 最小，因此選 B。',
      validate(raw) {
        return { correct: normalizeText(raw).toUpperCase() === 'B' };
      }
    },
    {
      id: 6,
      world: 1,
      topic: '分數應用題',
      zh: '圖書館內收藏了圖書 840 本，星期一借出了藏書的 1/7，星期二歸還的圖書數量是星期一借出的 3/4，星期二過後，圖書館內有藏書多少本？',
      en: 'There were 840 books in the library. On Monday, 1/7 of the books were borrowed. On Tuesday, the number of books returned was 3/4 of those borrowed on Monday. How many books were there in the library after Tuesday?',
      inputType: 'text',
      placeholder: '輸入數量',
      unit: '本',
      answerDisplay: '810 本',
      hint: '先計算星期一借出多少本，再計星期二歸還多少本，最後算出館內剩下的書本。',
      explanation: '星期一借出：840 × 1/7 = 120 本。星期二歸還：120 × 3/4 = 90 本。星期二過後館內藏書：840 − 120 + 90 = 810 本。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 810) < 1e-9) };
      }
    },
    {
      id: 7,
      world: 2,
      topic: '分數除法應用',
      zh: '一條繩子長 6 m，每 7/10 m 分成一段，最多可分成長度相同的繩子多少段？',
      en: 'A rope is 6 m long. If it is cut into pieces of 7/10 m long each, how many pieces of equal length will there be at most?',
      inputType: 'text',
      placeholder: '輸入段數（整數）',
      unit: '段',
      answerDisplay: '8 段',
      hint: '計算 6 ÷ (7/10)，注意問的是「最多可分成多少段完整相同的繩子」，餘下不夠一段不能算喔！',
      explanation: '6 ÷ (7/10) = 6 × 10/7 = 60/7 = 8 又 4/7，所以最多可分成 8 段。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        if (p && Math.abs(p.value - 60 / 7) < 1e-4) {
          return { correct: false, feedback: '計算方向正確！但問的是「最多可分成多少段」，不足一段的餘數要捨去喔！' };
        }
        return { correct: Boolean(p && p.type === 'decimal' && Math.abs(p.value - 8) < 1e-9) };
      }
    },
    {
      id: 8,
      world: 2,
      topic: '分數應用題',
      zh: '園裏有橙樹 270 棵，本地品種佔 3/5，而本地品種中，已結果的佔 5/9，未結果的本地橙樹有多少棵？',
      en: 'There are 270 orange trees in a garden. 3/5 of them are local species and 5/9 of the local species are in fruit. How many orange trees of local species are not in fruit?',
      inputType: 'text',
      placeholder: '輸入棵數',
      unit: '棵',
      answerDisplay: '72 棵',
      hint: '先算本地品種有幾多棵，再乘以未結果所佔的分數 (1 − 5/9)。',
      explanation: '本地橙樹有 270 × 3/5 = 162 棵。未結果佔 1 − 5/9 = 4/9，所以未結果的本地橙樹有 162 × 4/9 = 72 棵。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 72) < 1e-9) };
      }
    },
    {
      id: 9,
      world: 2,
      topic: '小數與分數互化',
      zh: '填寫 ? 代表的數：12.202 = 12 + 101 / ?',
      en: 'Find the missing number ?: 12.202 = 12 + 101 / ?',
      svgId: 'q9',
      inputType: 'text',
      placeholder: '輸入 ? 的數值',
      unit: '',
      answerDisplay: '500',
      hint: '把 0.202 寫成分數 202/1000，然後試著約簡！',
      explanation: '0.202 = 202/1000 = 101/500，因此 ? = 500。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 500) < 1e-9) };
      }
    },
    {
      id: 10,
      world: 2,
      topic: '小數應用題',
      zh: '小悅在喜樂快餐廳點了一份炸魚柳套餐和一杯雪糕新地，並以一張 $50 紙幣付款。收銀員告訴她該店的炸魚柳套餐現以特價發售，因此找回 $16.8 給她。炸魚柳套餐的售價比原價便宜了多少？',
      en: 'Grace ordered a fried fish fillet meal and an ice-cream sundae at Joy Fast Food Shop. Paying with a $50 note, the cashier told her the fried fish fillet meal was on sale and gave her $16.8 change. How much cheaper was the fried fish fillet meal?',
      svgId: 'q10',
      inputType: 'text',
      placeholder: '輸入金額',
      unit: '元 ($)',
      answerDisplay: '$8.6',
      hint: '先算小悅實際付了多少錢 ($50 − $16.8)，再算出原價總和 ($30.60 + $11.20)，兩者相減就是便宜的金額！',
      explanation: '實際付款：$50 − $16.8 = $33.2。原價總和：$30.60 + $11.20 = $41.8。便宜了：$41.8 − $33.2 = $8.6。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 8.6) < 1e-6) };
      }
    },
    {
      id: 11,
      world: 2,
      topic: '分數乘法與除法',
      zh: '三盒牛奶共有 1 又 8/25 L，小雲多買了牛奶 5 盒，共有牛奶多少？',
      en: 'There was 1 8/25 L of milk in three cartons. Winnie bought 5 more cartons of milk. How much milk did she have in total?',
      inputType: 'fraction',
      placeholder: '例：3 13/25 或 3.52',
      unit: 'L',
      answerDisplay: '3 又 13/25 L（或 3.52 L）',
      hint: '先算出 1 盒牛奶有多少，再注意「多買了 5 盒」，現在總共有 3 + 5 = 8 盒！',
      explanation: '1 盒牛奶 = 1又8/25 ÷ 3 = 33/25 ÷ 3 = 11/25 L。共有 3 + 5 = 8 盒，總共有 11/25 × 8 = 88/25 = 3 又 13/25 L (3.52 L)。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 88 / 25) < 1e-6) };
      }
    },
    {
      id: 12,
      world: 2,
      topic: '重量單位與小數',
      zh: '每包砂糖重 480 g，小雪買了砂糖 5 包，她焗製蛋糕用去砂糖 1.15 kg 後，還餘砂糖多少 kg？',
      en: 'Each bag of sugar weighed 480 g. Susan bought 5 bags of sugar and used 1.15 kg of sugar to bake cakes. How much sugar was left (in kg)?',
      inputType: 'text',
      placeholder: '輸入小數',
      unit: 'kg',
      answerDisplay: '1.25 kg',
      hint: '先算 5 包共重多少 g，記得把 g 換算成 kg（1000 g = 1 kg），再減去 1.15 kg！',
      explanation: '5 包總重：480 × 5 = 2400 g = 2.4 kg。餘下：2.4 − 1.15 = 1.25 kg。',
      validate(raw) {
        const s = normalizeText(raw).toLowerCase();
        if (/^1250\s*g$/.test(s)) return { correct: true };
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 1.25) < 1e-6) };
      }
    },
    {
      id: 13,
      world: 3,
      topic: '分數概念',
      zh: '一名烘焙師正在製作麵包卷，他將一塊麵團分成 8 等份，再將每份平均分成 3 份，每份製成一件麵包卷。最後，他將製成的所有麵包卷每 4 件裝成一盒。做每盒麵包卷所用的麵團佔原來麵團的幾分之幾？（以最簡分數作答）',
      en: 'A baker divides his dough into 8 equal pieces, then cuts each piece into 3 smaller pieces to make single rolls. He sells the rolls in boxes of 4. What fraction of the original dough is in one box of rolls? (in simplest form)',
      inputType: 'fraction',
      placeholder: '例：1/6',
      unit: '',
      answerDisplay: '1/6',
      hint: '先算整塊麵團一共製成多少件麵包卷（8 × 3），再看一盒 4 件佔全部的幾分之幾！',
      explanation: '全部共有 8 × 3 = 24 件麵包卷。每盒 4 件，佔原來麵團的 4/24 = 1/6。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        if (!p) return { correct: false };
        if (Math.abs(p.value - 1 / 6) < 1e-6) {
          if (p.type === 'fraction' && gcd(p.num, p.den) > 1) {
            return { correct: false, feedback: '數值啱呀，記得約簡成最簡分數喔！' };
          }
          if (p.type === 'fraction') return { correct: true };
          return { correct: false, feedback: '請用分數形式（例如 a/b）作答！' };
        }
        return { correct: false };
      }
    },
    {
      id: 14,
      world: 3,
      topic: '長度單位與分數加法',
      zh: '小仁踏單車 1020 m 由家到公園，再踏 13/25 km 由公園到圖書館，最後踏 2 又 3/10 km 由圖書館回到家，他踏單車的總路程長多少 km？',
      en: 'Ian cycled 1020 m from his house to the park, 13/25 km from the park to the library and 2 3/10 km from the library to his house. What was the total distance he cycled (in km)?',
      inputType: 'fraction',
      placeholder: '例：3 21/25 或 3.84',
      unit: 'km',
      answerDisplay: '3 又 21/25 km（或 3.84 km）',
      hint: '先把 1020 m 換算成 km（1 km = 1000 m，1020 m = 1.02 km = 1 又 1/50 km），再全部相加！',
      explanation: '1020 m = 1.02 km；13/25 km = 0.52 km；2 又 3/10 km = 2.3 km。總路程 = 1.02 + 0.52 + 2.3 = 3.84 km = 3 又 21/25 km。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 3.84) < 1e-6) };
      }
    },
    {
      id: 15,
      world: 3,
      topic: '平面圖形與多邊形',
      zh: '上圖是一個由 P、Q、R 和 S 組成的正八邊形，下列哪一項是不正確的？',
      en: 'The above figure is a regular octagon formed by shapes P, Q, R and S. Which of the following statements is incorrect?',
      svgId: 'q15',
      inputType: 'mc',
      options: [
        { key: 'A', zh: 'P 是等腰三角形', en: 'P is an isosceles triangle' },
        { key: 'B', zh: 'P 和 Q 組成一個梯形', en: 'P and Q make up a trapezium' },
        { key: 'C', zh: 'R 是直角三角形', en: 'R is a right-angled triangle' },
        { key: 'D', zh: 'S 是六邊形', en: 'S is a hexagon' }
      ],
      correctKey: 'D',
      answerDisplay: 'D（S 是五邊形，不是六邊形）',
      hint: '逐一檢查每個圖形的邊數和特徵，特別留意圖形 S 一共有多少條邊！',
      explanation: '圖形 S 共有 5 條邊（3 條正八邊形的邊加上 2 條內部線段），是一個五邊形而不是六邊形，所以 D 不正確。',
      validate(raw) {
        return { correct: normalizeText(raw).toUpperCase() === 'D' };
      }
    },
    {
      id: 16,
      world: 3,
      topic: '立體圖形摺紙圖樣',
      zh: '上圖的摺紙圖樣可摺成哪一種立體圖形？',
      en: 'What type of 3-D shape can be formed by folding the above net?',
      svgId: 'q16',
      inputType: 'mc',
      options: [
        { key: 'A', zh: '三角柱', en: 'Triangular prism' },
        { key: 'B', zh: '長方體', en: 'Cuboid' },
        { key: 'C', zh: '五角柱', en: 'Pentagonal prism' },
        { key: 'D', zh: '六角柱', en: 'Hexagonal prism' }
      ],
      correctKey: 'B',
      answerDisplay: 'B（長方體）',
      hint: '數一數中間排成一列的長方形側面共有多少個！',
      explanation: '摺紙圖樣中間有 4 個長方形側面，上下各有摺合的底面翼片，可摺成一個長方體 (cuboid)。',
      validate(raw) {
        return { correct: normalizeText(raw).toUpperCase() === 'B' };
      }
    },
    {
      id: 17,
      world: 3,
      topic: '方向與位置',
      zh: '如果公園在小屋的西北方，下列哪一個圖的方向坐標是正確的？',
      en: 'If the park is to the northwest of the house, which of the following figures has the correct compass sign?',
      inputType: 'mc',
      options: [
        { key: 'A', zh: '圖 A', en: 'Figure A', svgOpt: 'q17A' },
        { key: 'B', zh: '圖 B', en: 'Figure B', svgOpt: 'q17B' },
        { key: 'C', zh: '圖 C', en: 'Figure C', svgOpt: 'q17C' },
        { key: 'D', zh: '圖 D', en: 'Figure D', svgOpt: 'q17D' }
      ],
      correctKey: 'D',
      answerDisplay: 'D（北 N 指向下方）',
      hint: '從小屋走到公園是往紙面的「右下方」走。若「右下方」代表「西北方」，把日常指南針旋轉 180°，N 會指向哪裡？',
      explanation: '公園在小屋的右下方；若右下方是西北方，代表方向轉了 180°：下方是北 (N)、右方是西 (W)、上方是南 (S)、左方是東 (E)，故 D 正確。',
      validate(raw) {
        return { correct: normalizeText(raw).toUpperCase() === 'D' };
      }
    },
    {
      id: 18,
      world: 3,
      topic: '圓的認識',
      zh: '下列哪一項有關圓的描述是正確的？',
      en: 'Which of the following statements about a circle is correct?',
      inputType: 'mc',
      options: [
        { key: 'A', zh: '一個圓的圓周就是它的周界。', en: 'The circumference of a circle is same as its perimeter.' },
        { key: 'B', zh: '半徑的長度是直徑的兩倍。', en: 'The length of radius is twice that of diameter.' },
        { key: 'C', zh: '圓上的點與圓心的距離不一定相等。', en: 'All the points on a circle are not at equidistant from its centre.' },
        { key: 'D', zh: '半徑是圓內最長的線段。', en: 'A radius is the longest line segment in a circle.' }
      ],
      correctKey: 'A',
      answerDisplay: 'A（一個圓的圓周就是它的周界）',
      hint: '逐一檢視圓周、半徑與直徑的定義：直徑是半徑的 2 倍，亦是圓內最長的線段。',
      explanation: 'A 正確：圓的周界稱為圓周。B 錯（直徑才是半徑的 2 倍）；C 錯（圓上所有點與圓心距離相等）；D 錯（直徑才是圓內最長線段）。',
      validate(raw) {
        return { correct: normalizeText(raw).toUpperCase() === 'A' };
      }
    },
    {
      id: 19,
      world: 4,
      topic: '立體圖形截面',
      zh: '小琪將一個立體圖形平放，然後進行橫切，如果她得出一個圓形的截面，它是以下哪一種立體圖形？',
      en: 'Kay placed a 3-D shape on a horizontal surface and cut through it horizontally. If she got a circular cross section, which of the following 3-D shape was it?',
      inputType: 'mc',
      options: [
        { key: 'A', zh: '圓錐', en: 'Cone' },
        { key: 'B', zh: '三角柱', en: 'Triangular prism' },
        { key: 'C', zh: '四角錐', en: 'Quadrilateral pyramid' },
        { key: 'D', zh: '五角柱', en: 'Pentagonal prism' }
      ],
      correctKey: 'A',
      answerDisplay: 'A（圓錐）',
      hint: '角柱與角錐橫切出來的截面會是多邊形，只有曲面底圓的立體平放橫切才會得出圓形！',
      explanation: '把圓錐平放後橫切，切面是圓形；三角柱、四角錐和五角柱平放橫切的切面均為多邊形。',
      validate(raw) {
        return { correct: normalizeText(raw).toUpperCase() === 'A' };
      }
    },
    {
      id: 20,
      world: 4,
      topic: '立體圖形的稜',
      zh: '小迪用膠棒和膠珠組成一個三角柱的支架，如上圖所示。一個三角柱有多少條稜？',
      en: 'Dan uses plastic balls and plastic sticks to form the framework of a triangular prism as shown above. How many edges does a triangular prism have?',
      svgId: 'q20',
      inputType: 'text',
      placeholder: '輸入稜的數量',
      unit: '條',
      answerDisplay: '9 條',
      hint: '三角柱有兩個三角形底面，每個底面有 3 條邊，中間還有 3 條側稜。',
      explanation: '三角柱共有 3 + 3 + 3 = 9 條稜（即圖中 9 支膠棒）。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 9) < 1e-9) };
      }
    },
    {
      id: 21,
      world: 4,
      topic: '組合圖形面積',
      zh: '上圖由三個大小和形狀相同的長方形組成，陰影部分的面積是多少？',
      en: 'The above figure is formed by three rectangles of the same size and same shape. What is the area of the shaded part?',
      svgId: 'q21',
      inputType: 'text',
      placeholder: '輸入面積',
      unit: 'cm²',
      answerDisplay: '56 cm²',
      hint: '整個大圖面積是 3 個 8 × 4 = 96 cm²。把右邊 8 × 8 正方形分成 8 個相等小三角形，數一數陰影部分共佔整幅圖的十二分之幾！',
      explanation: '三個長方形總面積 = 8 × 4 × 3 = 96 cm²。左方長方形全陰影佔 4/12 (= 32 cm²)；右方大正方形共 8 個小三角形，有 3 個陰影佔全圖的 3/12 (= 24 cm²)。陰影總面積 = 96 × 7/12 = 56 cm²。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 56) < 1e-9) };
      }
    },
    {
      id: 22,
      world: 4,
      topic: '多邊形面積',
      zh: '上圖多邊形的面積是多少？',
      en: 'What is the area of the above polygon?',
      svgId: 'q22',
      inputType: 'text',
      placeholder: '輸入面積',
      unit: 'cm²',
      answerDisplay: '94 cm²',
      hint: '沿著虛線把圖形分成「上面的三角形」和「下面的梯形」！上面三角形的高是 11 − 6 = 5 cm。',
      explanation: '上方三角形面積 = 10 × (11 − 6) ÷ 2 = 25 cm²。下方梯形面積 = (10 + 13) × 6 ÷ 2 = 69 cm²。總面積 = 25 + 69 = 94 cm²。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 94) < 1e-9) };
      }
    },
    {
      id: 23,
      world: 4,
      topic: '體積切割',
      zh: '上圖是一件長方體木塊，要把木塊切去多少，才可以得出一個最大的正方體？',
      en: 'The above figure is a wooden cuboid. To get the largest cube, how much should be cut off from the cuboid?',
      svgId: 'q23',
      inputType: 'text',
      placeholder: '輸入切去的體積',
      unit: 'cm³',
      answerDisplay: '81 cm³',
      hint: '正方體每條邊必須相等，所以最大正方體的邊長受限於長方體最短的邊 (3 cm)。用長方體體積減去最大正方體體積！',
      explanation: '長方體體積 = 6 × 6 × 3 = 108 cm³。最大正方體邊長是 3 cm，體積 = 3 × 3 × 3 = 27 cm³。需切去 108 − 27 = 81 cm³。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 81) < 1e-9) };
      }
    },
    {
      id: 24,
      world: 4,
      topic: '周界關係',
      zh: '下面的長方形由 6 個相同的正方形組成。如果長方形的周界是 100 cm，每個正方形的周界是多少？',
      en: 'The rectangle below is formed by 6 identical squares. If the perimeter of the rectangle is 100 cm, what is the perimeter of each square?',
      svgId: 'q24',
      inputType: 'text',
      placeholder: '輸入周界',
      unit: 'cm',
      answerDisplay: '40 cm',
      hint: '數一數長方形的外圍周界是由多少條正方形的邊組成的！',
      explanation: '長方形外圍共有 (3 + 2) × 2 = 10 條正方形邊長。每條邊長 = 100 ÷ 10 = 10 cm。每個正方形的周界 = 10 × 4 = 40 cm。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 40) < 1e-9) };
      }
    },
    {
      id: 25,
      world: 5,
      topic: '菱形與重疊周界',
      zh: '上圖由兩個大小相同的菱形部分重疊而成，P 和 Q 分別是兩個菱形的中心點。如果重疊部分的周界是 60 cm，全圖的周界是多少？',
      en: 'The above shape is formed by two identical rhombuses placed together. P and Q are the centres of the rhombuses. If the perimeter of the overlapped part is 60 cm, what is the perimeter of the shape?',
      svgId: 'q25',
      inputType: 'text',
      placeholder: '輸入全圖周界',
      unit: 'cm',
      answerDisplay: '180 cm',
      hint: 'P 和 Q 是中心點，所以重疊小菱形的邊長是大菱形邊長的一半！先求出大菱形的邊長，再數一數全圖外圍共幾條大菱形邊長！',
      explanation: '重疊小菱形每條邊是大菱形邊長的 1/2，4 條半邊合共等於 2 條大菱形邊長 = 60 cm，故大菱形邊長 = 30 cm。全圖外圍共有 3 + 3 = 6 條大菱形邊長，總周界 = 30 × 6 = 180 cm。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 180) < 1e-9) };
      }
    },
    {
      id: 26,
      world: 5,
      topic: '體積與容量應用',
      zh: '卡車上載有一個貨櫃，貨櫃的尺寸是 4 m × 2.5 m × 1.5 m，它需要運送微波爐，而每部微波爐佔有 37 000 cm³ 的空間，卡車每次最多可運送微波爐多少部？',
      en: 'A container has dimensions of 4 m × 2.5 m × 1.5 m. It needs to transport microwave ovens, each taking 37 000 cm³ of space. How many microwave ovens can the truck transport each trip?',
      inputType: 'text',
      placeholder: '輸入數量（整數）',
      unit: '部',
      answerDisplay: '405 部',
      hint: '先算出貨櫃體積（m³），再把 1 m³ = 1 000 000 cm³ 換算成 cm³，然後除以 37 000！',
      explanation: '貨櫃體積 = 4 × 2.5 × 1.5 = 15 m³ = 15 000 000 cm³。15 000 000 ÷ 37 000 = 405.4...，所以最多可運送 405 部。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && p.type === 'decimal' && Math.abs(p.value - 405) < 1e-9) };
      }
    },
    {
      id: 27,
      world: 5,
      topic: '複合棒形圖',
      zh: '根據以上的統計圖，男生人數佔參與是次調查的小學生總人數的幾分之幾？（以最簡分數作答）',
      en: 'According to the above graph, what fraction of the primary students who took part in the survey are boys? (in simplest form)',
      svgId: 'q27',
      inputType: 'fraction',
      placeholder: '例：43/80',
      unit: '',
      answerDisplay: '43/80',
      hint: '每小格代表 0.2 百人（20 人）。深灰色是男生，把四項運動的男生相加，再除以四項運動的總人數！',
      explanation: '男生：羽毛球 2.0 + 足球 2.6 + 網球 1.2 + 籃球 2.8 = 8.6 百人 (860 人)。總人數：4.0 + 4.2 + 3.2 + 4.6 = 16.0 百人 (1600 人)。分數 = 860/1600 = 43/80。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        if (!p) return { correct: false };
        if (Math.abs(p.value - 43 / 80) < 1e-6) {
          if (p.type === 'fraction' && gcd(p.num, p.den) > 1) {
            return { correct: false, feedback: '算對比例了！但記得要約簡成最簡分數喔！' };
          }
          if (p.type === 'fraction') return { correct: true };
          return { correct: false, feedback: '請用分數形式（例如 a/b）作答！' };
        }
        return { correct: false };
      }
    },
    {
      id: 28,
      world: 5,
      topic: '複式棒形圖',
      zh: '根據以上的統計圖，以下哪一項是正確的？',
      en: 'According to the above graph, which of the following is correct?',
      svgId: 'q28',
      inputType: 'mc',
      options: [
        { key: 'A', zh: '黃太花費的總額是 $1100。', en: 'The total amount of money spent by Mrs Wong was $1100.' },
        { key: 'B', zh: '李太於惠眾花費的金額比於千佳花費的少 $200。', en: 'Mrs Lee spent $200 less at WaiChong than at ChinKai.' },
        { key: 'C', zh: '陳太於千佳花費的金額比於惠眾花費的多 $300。', en: 'Mrs Chan spent $300 more at ChinKai than at WaiChong.' },
        { key: 'D', zh: '何太於千佳花費的金額是於惠眾花費的 4 倍。', en: 'The money spent by Mrs Ho at ChinKai is four times that at WaiChong.' }
      ],
      correctKey: 'A',
      answerDisplay: 'A（黃太花費的總額是 $1100）',
      hint: '注意縱軸單位是「百元」！逐一核對每位女士在惠眾和千佳的棒形高度。',
      explanation: '黃太：惠眾 $750 + 千佳 $350 = $1100（A 正確）。李太差額為 $600 − $350 = $250；陳太千佳比惠眾少 $300；何太 700 ÷ 200 = 3.5 倍。',
      validate(raw) {
        return { correct: normalizeText(raw).toUpperCase() === 'A' };
      }
    },
    {
      id: 29,
      world: 5,
      topic: '代數式',
      zh: '小茵量度四封信的重量，它們的總重量是 140 g，其中三封信分別重 26 g、29 g 和 Y g，餘下的一封信重多少 g？（以代數式表示，答案含 Y）',
      en: 'Daisy weighed four letters. Their total weight was 140 g. Three of them weighed 26 g, 29 g and Y g respectively. How much did the last letter weigh in g? (Express in terms of Y)',
      inputType: 'algebra',
      placeholder: '例：85-Y',
      unit: 'g',
      answerDisplay: '(85 − Y) g',
      hint: '總重量 140 減去已知的三封信重量（26 + 29 + Y），先將數字部分化簡！',
      explanation: '140 − 26 − 29 − Y = 85 − Y，所以餘下一封信重 (85 − Y) g。',
      validate(raw) {
        let s = normalizeText(raw).replace(/\s+/g, '');
        s = s.replace(/g$/i, '').replace(/^\((.+)\)$/, '$1');
        // Accept 85-Y, 85-y, -Y+85, -y+85
        if (/^(85-[yY]|-[yY]\+85)$/.test(s)) {
          return { correct: true };
        }
        if (/^[yY]-85$/.test(s)) {
          return { correct: false, feedback: '小心順序！是用總重量 140 減去其他信，不是 Y 減去數字喔！' };
        }
        if (/^140-26-29-[yY]$/.test(s) || /^140-\(26\+29\+[yY]\)$/.test(s)) {
          return { correct: false, feedback: '要把 140 − 26 − 29 先化簡計出來喔！' };
        }
        return { correct: false };
      }
    },
    {
      id: 30,
      world: 5,
      topic: '簡易方程',
      zh: '如果 x/2 − 12 = 12，那麼 2x = ?',
      en: 'If x/2 − 12 = 12, then 2x = ?',
      svgId: 'q30',
      inputType: 'text',
      placeholder: '輸入 2x 的數值',
      unit: '',
      answerDisplay: '96',
      hint: '先求出 x 的值（x/2 = 12 + 12 = 24），題目問的是 2x，不是 x 喔！',
      explanation: 'x/2 − 12 = 12 ⇒ x/2 = 24 ⇒ x = 48。最後題目要求 2x，所以 2x = 2 × 48 = 96。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        if (p && Math.abs(p.value - 48) < 1e-9) {
          return { correct: false, feedback: 'x = 48 是對的！不過題目問的是「2x = ?」喔，再乘 2 吧！' };
        }
        return { correct: Boolean(p && Math.abs(p.value - 96) < 1e-9) };
      }
    }
  ];

  const QUESTIONS_P4 = [
    numQ({
      id: 1, world: 1, topic: '大數加法',
      zh: '「342 189」最少要加上多少，才會變成一個七位數？',
      en: 'What is the smallest number that must be added to 342 189 to make it a 7-digit number?',
      expected: 657811, requireInteger: true, placeholder: '輸入整數', unit: '', answerDisplay: '657 811',
      hint: '最小的七位數是 1 000 000！用 1 000 000 減去 342 189。',
      explanation: '最小的七位數是 1 000 000，所以最少加上 1 000 000 − 342 189 = 657 811。'
    }),
    mcQ({
      id: 2, world: 1, topic: '因數與倍數應用',
      zh: '哥哥小偉今年 10 歲，他的歲數是弟弟小澤的倍數。已知他們不是在同一年出生的，下列哪一組可能是小澤今年的歲數？',
      en: 'Wai is 10 years old this year. His age is a multiple of his younger brother Jack’s age. Knowing they were not born in the same year, which of the following shows all possible ages of Jack?',
      options: [
        { key: 'A', zh: '1 歲、5 歲', en: '1, 5' },
        { key: 'B', zh: '2 歲、5 歲', en: '2, 5' },
        { key: 'C', zh: '1 歲、2 歲、5 歲', en: '1, 2, 5' },
        { key: 'D', zh: '1 歲、2 歲、5 歲、10 歲', en: '1, 2, 5, 10' }
      ],
      correctKey: 'C', answerDisplay: 'C（1、2、5 歲）',
      hint: '10 的因數有 1, 2, 5, 10，但他們「不是在同一年出生」，所以弟弟不可能是 10 歲！',
      explanation: '小澤的歲數是 10 的因數（1, 2, 5, 10），但因不同年出生，不能是 10 歲，因此可能是 1、2 或 5 歲 (C)。'
    }),
    mcQ({
      id: 3, world: 1, topic: '質因數分解與 HCF/LCM',
      zh: '以下哪一組數的最大公因數 (H.C.F.) 是 6，最小公倍數 (L.C.M.) 是 300？',
      en: 'Which pair of numbers has H.C.F. = 6 and L.C.M. = 300?',
      options: [
        { key: 'A', zh: '2 × 7 和 2 × 2 × 3 × 5', en: '2 × 7 and 2 × 2 × 3 × 5' },
        { key: 'B', zh: '2 × 3 × 5 和 2 × 2 × 3 × 5', en: '2 × 3 × 5 and 2 × 2 × 3 × 5' },
        { key: 'C', zh: '2 × 2 × 3 和 2 × 3 × 5 × 5', en: '2 × 2 × 3 and 2 × 3 × 5 × 5' },
        { key: 'D', zh: '3 × 5 和 2 × 2 × 3 × 5', en: '3 × 5 and 2 × 2 × 3 × 5' }
      ],
      correctKey: 'C', answerDisplay: 'C（12 和 150）',
      hint: 'H.C.F. = 6 = 2 × 3，L.C.M. = 300 = 2 × 2 × 3 × 5 × 5！檢查哪一組剛好都有一個 2、一個 3，且最多有兩個 2 和兩個 5！',
      explanation: 'C 組兩數為 2×2×3 (= 12) 和 2×3×5×5 (= 150)，H.C.F. = 2×3 = 6，L.C.M. = 2×2×3×5×5 = 300。'
    }),
    numQ({
      id: 4, world: 1, topic: '價錢比較與整數不等式',
      zh: '某泳池每次入場費是 $28，月票收費是 $300（不限次數）。一個月內最少要入場多少次，購買月票才會比每次買票便宜？',
      en: 'A swimming pool charges $28 per entry, or $300 for an unlimited monthly pass. At least how many times must one visit in a month for the monthly pass to be cheaper?',
      expected: 11, requireInteger: true, placeholder: '輸入最少次數', unit: '次', answerDisplay: '11 次',
      wrongChecks: [{ val: 10, feedback: '10 次只需要 28 × 10 = $280，還比月票 $300 便宜喔！' }],
      hint: '計算 300 ÷ 28 = 10 餘 20：10 次付 $280，第 11 次付 $308 > $300！',
      explanation: '10 次需 $280（月票較貴）；11 次需 $308（> $300），所以最少入場 11 次購買月票較便宜。'
    }),
    numQ({
      id: 5, world: 1, topic: '小數四則與單位換算',
      zh: '媽媽買了 2.2 kg 紅豆和 7.48 kg 綠豆，用去其中 1.76 kg 煮糖水後，把餘下的豆平均分成 44 袋。每袋豆重多少 g？',
      en: 'Mum bought 2.2 kg of red beans and 7.48 kg of green beans. After using 1.76 kg, she packed the rest equally into 44 bags. What is the weight of each bag in g?',
      expected: 180, placeholder: '輸入克數 (g)', unit: 'g', answerDisplay: '180 g',
      wrongChecks: [{ val: 0.18, feedback: '0.18 是公斤 (kg)，題目要求以克 (g) 作答喔！乘以 1000！' }],
      hint: '先算餘下總重量 (2.2 + 7.48 − 1.76) = 7.92 kg，化為 7920 g 再除以 44！',
      explanation: '餘下豆總重 = 2.2 + 7.48 − 1.76 = 7.92 kg = 7920 g。每袋重 = 7920 ÷ 44 = 180 g。'
    }),
    numQ({
      id: 6, world: 1, topic: '百分數與多邊形分割',
      zh: '上圖由兩個大小相同的正六邊形組成，陰影部分佔全圖的百分之幾？（分數部分請用空格隔開，如 45 5/6）',
      en: 'The figure consists of two identical regular hexagons. What percentage of the whole figure is shaded? (Enter mixed number like 45 5/6)',
      svgId: 'p4_q6',
      expected: 45 + 5 / 6, tol: 0.01, placeholder: '輸入百分數，如 45 5/6', unit: '%', answerDisplay: '45 又 5/6 %',
      hint: '每個正六邊形被分成 12 個相等小三角形，兩個共 24 格！數一數陰影有幾格，再乘 100%！',
      explanation: '全圖共 24 個相等小三角形，陰影佔 11 個。百分比 = (11/24) × 100% = 275/6 % = 45 又 5/6 %。'
    }),
    mcQ({
      id: 7, world: 2, topic: '等值分數',
      zh: '已知 ★/5 = 20/◆，而且這是一個真分數。以下哪一組可能是 ★ 和 ◆ 的值？',
      en: 'Given ★/5 = 20/◆, and it is a proper fraction. Which pair of values could ★ and ◆ be?',
      options: [
        { key: 'A', zh: '★ = 4，◆ = 25', en: '★ = 4, ◆ = 25' },
        { key: 'B', zh: '★ = 1，◆ = 25', en: '★ = 1, ◆ = 25' },
        { key: 'C', zh: '★ = 2，◆ = 10', en: '★ = 2, ◆ = 10' },
        { key: 'D', zh: '★ = 4，◆ = 50', en: '★ = 4, ◆ = 50' }
      ],
      correctKey: 'A', answerDisplay: 'A（★ = 4，◆ = 25）',
      hint: '「等值分數」交叉相乘一定相等：★ × ◆ = 5 × 20 = 100，而且真分數即 ★ < 5！',
      explanation: '★ × ◆ = 5 × 20 = 100。選項 A 中 4 × 25 = 100 且 4/5 = 20/25 是真分數，正確！'
    }),
    mcQ({
      id: 8, world: 2, topic: '分數小數比較與最接近值',
      zh: '右表是俊賢星期一至星期四的跑步距離。他在哪一天跑的距離最接近 1 km？',
      en: 'The table shows Yin’s running distances from Mon to Thu. On which day was his distance closest to 1 km?',
      svgId: 'p4_q8',
      options: [
        { key: 'A', zh: '星期一（1 又 2/25 km）', en: 'Monday (1 2/25 km)' },
        { key: 'B', zh: '星期二（0.81 km）', en: 'Tuesday (0.81 km)' },
        { key: 'C', zh: '星期三（1.12 km）', en: 'Wednesday (1.12 km)' },
        { key: 'D', zh: '星期四（9/10 km）', en: 'Thursday (9/10 km)' }
      ],
      correctKey: 'A', answerDisplay: 'A（星期一）',
      hint: '先全部化成小數，再看看每個數跟 1.00 相差多少！',
      explanation: '星期一 1 2/25 = 1.08（差 0.08）；星期二 0.81（差 0.19）；星期三 1.12（差 0.12）；星期四 0.9（差 0.10）。相差最小是星期一 (A)。'
    }),
    numQ({
      id: 9, world: 2, topic: '小數除法與單位換算',
      zh: '現有 2.3 kg 芝麻粉和 4.2 kg 杏仁粉，把它們全部混合後平均分裝成 50 小包，每小包重多少 g？',
      en: '2.3 kg of sesame powder and 4.2 kg of almond powder are mixed and packed equally into 50 small packets. What is the weight of each packet in g?',
      expected: 130, placeholder: '輸入克數 (g)', unit: 'g', answerDisplay: '130 g',
      wrongChecks: [{ val: 0.13, feedback: '0.13 是 kg，題目問多少克 (g) 喔！' }],
      hint: '總重量 = 2.3 + 4.2 = 6.5 kg = 6500 g，再除以 50。',
      explanation: '總重 = (2.3 + 4.2) kg = 6.5 kg = 6500 g。每包重 = 6500 ÷ 50 = 130 g。'
    }),
    numQ({
      id: 10, world: 2, topic: '分數與小數混合應用',
      zh: '小亨有 $113，弟弟有 $83。兩人各自拿出自己零用錢的 2/5 合買一份禮物給媽媽，付款後還餘 $2.5，這份禮物的售價是多少元？',
      en: 'Henry has $113 and his brother has $83. Each takes 2/5 of their money to buy a gift together, with $2.5 left after paying. What is the price of the gift?',
      expected: 75.9, placeholder: '輸入金額', unit: '元 ($)', answerDisplay: '$75.9',
      hint: '兩人拿出的錢合共是 (113 + 83) × 2/5 = 196 × 0.4 = $78.4，減去餘下的 $2.5！',
      explanation: '合共拿出 = (113 + 83) × 2/5 = 196 × 0.4 = $78.4。禮物售價 = 78.4 − 2.5 = $75.9。'
    }),
    numQ({
      id: 11, world: 2, topic: '小數乘法與工資計算',
      zh: '「超級洗衣店」招聘兼職員工：每天工作 3.5 小時，時薪 $50。小芳在這洗衣店兼職工作 20 天，共可得薪金多少？',
      en: 'Super Laundry hires part-time staff for 3.5 hours/day at $50/hour. Fanny works for 20 days. How much salary does she get in total?',
      svgId: 'p4_q11',
      expected: 3500, placeholder: '輸入薪金', unit: '元 ($)', answerDisplay: '$3500',
      hint: '總工時 = 3.5 × 20 = 70 小時，再乘以時薪 $50！',
      explanation: '每天薪金 = 3.5 × 50 = $175。20 天共得 = 175 × 20 = $3500。'
    }),
    numQ({
      id: 12, world: 2, topic: '百分數（出席率）',
      zh: '6A 班有男生 17 人、女生 23 人。今天有 2 位同學缺席，今天 6A 班的出席率是多少？',
      en: 'Class 6A has 17 boys and 23 girls. Today 2 students are absent. What is the attendance rate of Class 6A today?',
      expected: 95, placeholder: '輸入百分數數字', unit: '%', answerDisplay: '95%',
      wrongChecks: [{ val: 5, feedback: '5% 是「缺席率」，題目問的是「出席率」喔！' }],
      hint: '全班共有 17 + 23 = 40 人，出席人數 = 40 − 2 = 38 人，再計 38 ÷ 40 × 100%！',
      explanation: '全班共 17 + 23 = 40 人，出席 38 人。出席率 = (38 ÷ 40) × 100% = 95%。'
    }),
    numQ({
      id: 13, world: 3, topic: '折扣與盈利',
      zh: '一件運動衣成本是 $200，標價是 $390。店主以低於標價 25% 賣出這件運動衣，可獲利多少元？',
      en: 'A sportswear item costs $200 and is marked at $390. If it is sold at 25% below the marked price, how much profit does the shopkeeper make?',
      svgId: 'p4_q13',
      expected: 92.5, placeholder: '輸入盈利金額', unit: '元 ($)', answerDisplay: '$92.5',
      hint: '售價 = 390 × (1 − 25%) = $292.5，再用「售價 − 成本 ($200)」求出盈利！',
      explanation: '實際售價 = 390 × 75% = $292.5。獲利 = 292.5 − 200 = $92.5。'
    }),
    mcQ({
      id: 14, world: 3, topic: '四邊形共同性質',
      zh: '正方形、菱形和平行四邊形都有以下哪項共同性質？',
      en: 'Which property do a square, a rhombus and a parallelogram ALL share?',
      options: [
        { key: 'A', zh: '四個角都相等', en: 'Four equal angles' },
        { key: 'B', zh: '四條邊都相等', en: 'Four equal sides' },
        { key: 'C', zh: '最少有一個銳角', en: 'At least one acute angle' },
        { key: 'D', zh: '兩組對邊分別平行', en: 'Opposite sides are parallel' }
      ],
      correctKey: 'D', answerDisplay: 'D（對邊平行）',
      hint: '正方形沒有銳角（排除 C），菱形四角不一定等（排除 A），一般平行四邊形四邊不一定等（排除 B）！',
      explanation: '正方形、菱形與平行四邊形都屬於平行四邊形家族，必定有兩組對邊平行 (D)。'
    }),
    numQ({
      id: 15, world: 3, topic: '圓與百分數',
      zh: '上圖中三個圓的圓心分別是 X、Y 和 Z。大圓 (Z) 內剛好並排著 2 個中圓 (Y)，中圓內剛好並排著 2 個小圓 (X)。小圓半徑是大圓直徑的百分之幾？',
      en: 'Three sets of tangent circles have centres X, Y and Z. Two medium circles fit across the large circle diameter, and two small circles fit across a medium circle diameter. What percentage of the large circle diameter is the small circle radius?',
      svgId: 'p4_q15',
      expected: 12.5, placeholder: '輸入百分數數字', unit: '%', answerDisplay: '12.5%',
      hint: '設大圓直徑為 8 個單位：中圓直徑 = 4，小圓直徑 = 2，小圓半徑 = 1！那麼 1 ÷ 8 是百分之幾？',
      explanation: '小圓直徑 = 大圓直徑 × 1/4，所以小圓半徑 = 小圓直徑 × 1/2 = 大圓直徑 × 1/8 = 12.5%。'
    }),
    mcQ({
      id: 16, world: 3, topic: '對稱軸數量',
      zh: '以下哪一個平面圖形的對稱軸數量最多？',
      en: 'Which of the following 2D shapes has the largest number of lines of symmetry?',
      options: [
        { key: 'A', zh: '正方形', en: 'Square' },
        { key: 'B', zh: '等邊三角形', en: 'Equilateral triangle' },
        { key: 'C', zh: '等腰梯形', en: 'Isosceles trapezium' },
        { key: 'D', zh: '圓形', en: 'Circle' }
      ],
      correctKey: 'D', answerDisplay: 'D（圓形）',
      hint: '圓形有任何一條經過圓心的直徑都可以作對稱軸，有無數條喔！',
      explanation: '正方形有 4 條、等邊三角形有 3 條、等腰梯形有 1 條，而圓形有無數條對稱軸，最多！(D)'
    }),
    mcQ({
      id: 17, world: 3, topic: '方向應用',
      zh: '明明從起點向西南方走了 5 km，再向西北方走了 5 km。他現在應該向哪一個方向走，才能以最短路線回到起點？',
      en: 'Ming walked 5 km South-West from the start, then 5 km North-West. Which direction should he walk to return to the start by the shortest path?',
      options: [
        { key: 'A', zh: '東方', en: 'East' },
        { key: 'B', zh: '西方', en: 'West' },
        { key: 'C', zh: '東南方', en: 'South-East' },
        { key: 'D', zh: '東北方', en: 'North-East' }
      ],
      correctKey: 'A', answerDisplay: 'A（東方）',
      hint: '在紙上畫一個 90° 的「<」形：先往左下 45° 走 5 km，再往左上 45° 走 5 km，最後位置在起點的正左方（正西）！',
      explanation: '先向西南 5 km 再向西北 5 km，上下位移抵銷，最終位處起點的正西方。回起點最短路線是向東方 (A)。'
    }),
    numQ({
      id: 18, world: 3, topic: '摺紙圖樣與稜數',
      zh: '上圖是一個四邊形底角錐體的摺紙圖樣。這個摺紙圖樣摺成的立體圖形，與一個標準四角錐體的稜數相差多少條？',
      en: 'Above is the net of a quadrilateral pyramid. What is the difference in the number of edges between the folded 3D shape and a quadrilateral pyramid?',
      svgId: 'p4_q18',
      expected: 0, requireInteger: true, placeholder: '輸入相差稜數', unit: '條', answerDisplay: '0 條',
      hint: '這個摺紙圖樣摺起來本來就是一個四角錐體！兩者稜數完全一樣（都是 8 條）！',
      explanation: '摺成後就是四角錐體，共有 8 條稜，所以相差 8 − 8 = 0 條。'
    }),
    mcQ({
      id: 19, world: 4, topic: '對稱軸識別',
      zh: '觀察上圖方格紙上的四個圖形 P、Q、R、S，哪兩個圖形只有 1 條對稱軸？',
      en: 'Observe the four figures P, Q, R and S on the grid above. Which two figures have ONLY 1 line of symmetry?',
      svgId: 'p4_q19',
      options: [
        { key: 'A', zh: 'P 和 Q', en: 'P and Q' },
        { key: 'B', zh: 'R 和 S', en: 'R and S' },
        { key: 'C', zh: 'Q 和 R', en: 'Q and R' },
        { key: 'D', zh: 'P 和 S', en: 'P and S' }
      ],
      correctKey: 'D', answerDisplay: 'D（P 和 S）',
      hint: 'Q 有 2 條對稱軸（橫和直），R 沒有對稱軸；P（箭頭形）和 S（等腰梯形）各有幾條？',
      explanation: 'P 只有 1 條對稱軸，Q 有 2 條，R 有 0 條，S 只有 1 條。因此只有 1 條對稱軸的是 P 和 S (D)。'
    }),
    numQ({
      id: 20, world: 4, topic: '立體裝盒最小體積',
      zh: '把一個底面直徑 7 cm、高 10 cm 的圓柱體直立放進一個長方體紙盒內，這個紙盒的最小體積是多少 cm³？',
      en: 'A cylinder with base diameter 7 cm and height 10 cm is placed upright into a cuboid box. What is the minimum volume of the box in cm³?',
      expected: 490, placeholder: '輸入最小體積 (cm³)', unit: 'cm³', answerDisplay: '490 cm³',
      hint: '紙盒的底面長和闊最少要等於圓柱體的直徑 7 cm，高最少等於 10 cm！',
      explanation: '紙盒最小尺寸為 7 cm × 7 cm × 10 cm，最小體積 = 7 × 7 × 10 = 490 cm³。'
    }),
    numQ({
      id: 21, world: 4, topic: '複合圖形周界（圓弧與三角形）',
      zh: '上圖由一個等邊三角形和一個四分之一個圓組成（半徑 15 cm）。求整幅圖的周界。（取 π = 3.14）',
      en: 'The figure consists of an equilateral triangle and a quarter-circle (radius 15 cm). Find the perimeter of the whole figure. (Take π = 3.14)',
      svgId: 'p4_q21',
      expected: 68.55, tol: 0.05, placeholder: '輸入周界 (cm)', unit: 'cm', answerDisplay: '68.55 cm',
      hint: '外圍周界 = 四分一圓弧長 + 2 條三角形外邊（各 15 cm）+ 1 條四分一圓的直邊（15 cm）— 共 3 條 15 cm 直邊 + 1/4 圓周！',
      explanation: '直邊總長 = 15 × 3 = 45 cm；四分一圓弧長 = (2 × 15 × 3.14) ÷ 4 = 23.55 cm。總周界 = 45 + 23.55 = 68.55 cm。'
    }),
    numQ({
      id: 22, world: 4, topic: '速率計算',
      zh: '一輛列車行駛了 18 km 的路程，共用了 18 分鐘。這輛列車的平均速率是多少 km/h？',
      en: 'A train travelled 18 km in 18 minutes. What was the average speed of the train in km/h?',
      expected: 60, placeholder: '輸入速率 (km/h)', unit: 'km/h', answerDisplay: '60 km/h',
      hint: '把 18 分鐘化為小時 (18/60 = 0.3 小時)，再用「距離 ÷ 時間」！',
      explanation: '18 分鐘 = 18/60 = 0.3 小時。平均速率 = 18 ÷ 0.3 = 60 km/h。'
    }),
    numQ({
      id: 23, world: 4, topic: '長方形內減三角形面積',
      zh: '上圖長方形長 18 cm、闊 10 cm，在兩角各畫出一個底 8 cm、高 8 cm 的直角白色三角形。求陰影部分的面積。',
      en: 'A 18 cm × 10 cm rectangle has two white right-angled triangles of base 8 cm and height 8 cm cut from the corners. Find the shaded area.',
      svgId: 'p4_q23',
      expected: 116, placeholder: '輸入面積 (cm²)', unit: 'cm²', answerDisplay: '116 cm²',
      hint: '長方形面積 = 18 × 10 = 180 cm²；兩個 8 × 8 直角三角形剛好拼成一個 8 × 8 正方形（64 cm²）！',
      explanation: '長方形面積 = 18 × 10 = 180 cm²。兩個白色三角形面積 = 2 × (8 × 8 ÷ 2) = 64 cm²。陰影面積 = 180 − 64 = 116 cm²。'
    }),
    numQ({
      id: 24, world: 4, topic: '排水法（水位下降）',
      zh: '長 20 cm、闊 18 cm 的水缸原本水深 9 cm。把一件魚缸擺設從水中取出後，水位下降了 0.5 cm。這件擺設的體積是多少 cm³？',
      en: 'A tank 20 cm long and 18 cm wide initially has water depth 9 cm. After removing an ornament, the water level drops by 0.5 cm. What is the volume of the ornament?',
      svgId: 'p4_q24',
      expected: 180, placeholder: '輸入體積 (cm³)', unit: 'cm³', answerDisplay: '180 cm³',
      hint: '體積 = 水缸底面積 × 下降水位高度（20 × 18 × 0.5）！原水深 9 cm 只是輔助資料！',
      explanation: '擺設體積 = 20 × 18 × 0.5 = 180 cm³。'
    }),
    numQ({
      id: 25, world: 5, topic: '行程圖與速率相差',
      zh: '根據上圖 P 車和 Q 車的行程圖，P 車和 Q 車由 08:00 至 10:30（共 2.5 小時）全程的平均速率相差多少 km/h？',
      en: 'According to the travel graph of vehicles P and Q above (08:00 to 10:30, 2.5 hours), what is the difference in their average speeds in km/h?',
      svgId: 'p4_q25',
      expected: 16, placeholder: '輸入速率相差 (km/h)', unit: 'km/h', answerDisplay: '16 km/h',
      hint: '由圖讀取 P 在 2.5 小時共走 100 km，Q 共走 60 km（兩者距離相差 40 km），用「距離差 ÷ 時間 2.5 小時」！',
      explanation: 'P 平均速率 = 100 ÷ 2.5 = 40 km/h；Q 平均速率 = 60 ÷ 2.5 = 24 km/h。兩者相差 40 − 24 = 16 km/h。'
    }),
    numQ({
      id: 26, world: 5, topic: '圓面積反求直徑',
      zh: '一個圓形的面積是 154 cm²，它的直徑是多少 cm？（取 π = 22/7）',
      en: 'The area of a circle is 154 cm². What is its diameter in cm? (Take π = 22/7)',
      expected: 14, placeholder: '輸入直徑 (cm)', unit: 'cm', answerDisplay: '14 cm',
      wrongChecks: [{ val: 7, feedback: '7 cm 是「半徑」，題目問的是「直徑」喔！記得乘 2！' }],
      hint: 'r × r × 22/7 = 154 ⇒ r × r = 49，求出半徑 r 後記得乘以 2！',
      explanation: 'r² = 154 ÷ (22/7) = 49 ⇒ 半徑 r = 7 cm。所以直徑 = 7 × 2 = 14 cm。'
    }),
    numQ({
      id: 27, world: 5, topic: '折線圖讀數',
      zh: '根據上圖病人的體溫折線圖，病人體溫在 37°C 或以上的時間共有多少小時？',
      en: 'According to the patient temperature line graph above, for how many hours in total was the patient’s temperature 37°C or above?',
      svgId: 'p4_q27',
      expected: 3.5, placeholder: '輸入小時', unit: '小時', answerDisplay: '3.5 小時',
      hint: '找出體溫曲線高於或等於 37°C 的時段（17:30 至 21:00），計算共經過幾小時！',
      explanation: '從 17:30 升至 37°C 起，一直維持在 37°C 或以上直至 21:00 才降回 37°C 以下，共 21:00 − 17:30 = 3.5 小時。'
    }),
    numQ({
      id: 28, world: 5, topic: '圓形圖與比例計算',
      zh: '上圖圓形圖顯示足球場各看台觀眾人數分佈。已知南看台佔 20% 共有 25 000 人，而中央看台佔 42%，中央看台有多少位觀眾？',
      en: 'The pie chart shows spectators in each stand. South Stand accounts for 20% with 25 000 people, and Centre Stand accounts for 42%. How many spectators are in the Centre Stand?',
      svgId: 'p4_q28',
      expected: 52500, requireInteger: true, placeholder: '輸入人數', unit: '人', answerDisplay: '52 500 人',
      hint: '先用 25 000 ÷ 20% 算出全部觀眾總人數 (= 125 000)，再乘以 42%！',
      explanation: '總人數 = 25 000 ÷ 20% = 125 000 人。中央看台人數 = 125 000 × 42% = 52 500 人。'
    }),
    algQ({
      id: 29, world: 5, topic: '代數式應用題',
      zh: '一份測驗卷總分 100 分，共有 5 條問答題和若干條選擇題。每條問答題佔 8 分，每條選擇題佔 N 分。這份測驗卷共有選擇題多少條？（以最簡代數式表示）',
      en: 'A test paper has a total of 100 marks, consisting of 5 long questions (8 marks each) and some MC questions (N marks each). How many MC questions are there? (in terms of N)',
      placeholder: '例：60/N', unit: '條', answerDisplay: '60/N',
      patterns: [/^60\/n$/i, /^60÷n$/i],
      feedbackChecks: [{ re: /^\(100-40\)\/n$/i, feedback: '把 100 − 40 化簡計成 60 喔！' }, { re: /^\(100-5\*8\)\/n$/i, feedback: '把 100 − 5 × 8 化簡成 60 喔！' }],
      hint: '先算問答題總分：5 × 8 = 40 分；餘下選擇題共 100 − 40 = 60 分，除以每條 N 分！',
      explanation: '問答題佔 5 × 8 = 40 分，選擇題共佔 100 − 40 = 60 分。選擇題題數 = 60/N 條。'
    }),
    numQ({
      id: 30, world: 5, topic: '小數分數方程',
      zh: '如果 1.8 = (2/3)x − 9，那麼 2x = ?',
      en: 'If 1.8 = (2/3)x − 9, then 2x = ?',
      expected: 32.4, tol: 1e-4, placeholder: '輸入 2x 的數值', unit: '', answerDisplay: '32.4',
      wrongChecks: [{ val: 16.2, feedback: 'x = 16.2 是對的！但題目問的是「2x = ?」，再乘 2 喔！' }],
      hint: '先把 −9 移項過去變成 1.8 + 9 = 10.8 = (2/3)x，解出 x = 16.2，最後計 2x！',
      explanation: '(2/3)x = 1.8 + 9 = 10.8 ⇒ x = 10.8 × 3 ÷ 2 = 16.2。所以 2x = 2 × 16.2 = 32.4。'
    })
  ];

  const QUESTIONS_P5 = [
    mcQ({
      id: 1, world: 1, topic: '估算除法',
      zh: '下列哪一道算式最適合用來估計「157 780 ÷ 460」的結果？',
      en: 'Which expression is best for estimating the result of "157 780 ÷ 460"?',
      options: [
        { key: 'A', zh: '150 000 ÷ 400', en: '150 000 ÷ 400' },
        { key: 'B', zh: '150 000 ÷ 500', en: '150 000 ÷ 500' },
        { key: 'C', zh: '160 000 ÷ 400', en: '160 000 ÷ 400' },
        { key: 'D', zh: '160 000 ÷ 500', en: '160 000 ÷ 500' }
      ],
      correctKey: 'D', answerDisplay: 'D（160 000 ÷ 500）',
      hint: '取最高兩位有效數字或四捨五入至整萬與整百：157 780 ≈ 160 000，460 ≈ 500！',
      explanation: '157 780 四捨五入至萬位是 160 000，460 四捨五入至百位是 500，最接近的估計式是 160 000 ÷ 500 (D)。'
    }),
    numQ({
      id: 2, world: 1, topic: '倍數與 HCF/LCM',
      zh: 'M 的首三個倍數是 15、30、45；N 的首三個倍數是 12、24、36。求 M 和 N 的最大公因數 (H.C.F.) 與最小公倍數 (L.C.M.) 的積。',
      en: 'The first 3 multiples of M are 15, 30, 45; the first 3 multiples of N are 12, 24, 36. Find the product of the H.C.F. and L.C.M. of M and N.',
      expected: 180, requireInteger: true, placeholder: '輸入乘積', unit: '', answerDisplay: '180',
      hint: 'M 就是它的第 1 個倍數 15，N 是 12！另外記住：H.C.F. × L.C.M. = M × N！',
      explanation: 'M = 15，N = 12。兩數之積 = H.C.F. × L.C.M. = 15 × 12 = 180（H.C.F.=3, L.C.M.=60, 3×60=180）。'
    }),
    numQ({
      id: 3, world: 1, topic: '數字卡與公倍數',
      zh: '用三張數字卡「0」、「1」、「8」拼出一個最小的三位數，而且這個數是 12 和 18 的公倍數。這個三位數是多少？',
      en: 'Use the three cards "0", "1", "8" to form the smallest 3-digit number that is a common multiple of 12 and 18. What is this number?',
      svgId: 'p5_q3',
      expected: 108, requireInteger: true, placeholder: '輸入三位數', unit: '', answerDisplay: '108',
      hint: '0 不能放在百位，所以最小的三位數組合可能是 108，檢查它能不能被 12 和 18 整除！',
      explanation: '12 和 18 的 L.C.M. 是 36。用 0, 1, 8 組成最小三位數是 108，而 108 = 36 × 3，符合要求！'
    }),
    numQ({
      id: 4, world: 1, topic: '乘除應用題',
      zh: '文具店有 32 盒膠擦，店主把膠擦每 3 塊包裝成一包，每包售 $10。全部膠擦賣出後共收款 $960，每盒原本有膠擦多少塊？',
      en: 'A shop has 32 boxes of erasers. They are packed into packs of 3 erasers each, sold at $10/pack. Total sales revenue is $960. How many erasers were in each box originally?',
      expected: 9, requireInteger: true, placeholder: '輸入塊數', unit: '塊', answerDisplay: '9 塊',
      hint: '共賣出 960 ÷ 10 = 96 包，即共有 96 × 3 = 288 塊膠擦，除以 32 盒！',
      explanation: '共賣出包數 = 960 ÷ 10 = 96 包，總塊數 = 96 × 3 = 288 塊。每盒有 288 ÷ 32 = 9 塊。'
    }),
    fracQ({
      id: 5, world: 1, topic: '分數佔比（和差問題）',
      zh: '舞蹈班共有 36 位學員，其中男生比女生多 8 人。男生人數佔全班學員的幾分之幾？（以最簡分數作答）',
      en: 'A dance class has 36 students, with 8 more boys than girls. What fraction of the whole class are boys? (Answer as a simplified fraction)',
      exactNum: 11, exactDen: 18, placeholder: '例：11/18', unit: '', answerDisplay: '11/18',
      hint: '先求出男生人數：(36 + 8) ÷ 2 = 22 人！再寫成 22/36 並約簡！',
      explanation: '男生人數 = (36 + 8) ÷ 2 = 22 人。男生佔全班 22/36 = 11/18。'
    }),
    fracQ({
      id: 6, world: 1, topic: '分數餘下量',
      zh: '小強把零用錢的 1/5 用來買食物，把餘下零用錢的 2/3 用來付交通費，最後其餘的儲蓄起來。儲蓄的款項佔原本零用錢的幾分之幾？',
      en: 'John spends 1/5 of his pocket money on food, 2/3 of the REMAINDER on transport, and saves the rest. What fraction of his original pocket money does he save?',
      exactNum: 4, exactDen: 15, placeholder: '例：4/15', unit: '', answerDisplay: '4/15',
      hint: '買食物後餘下 1 − 1/5 = 4/5。交通用去餘下的 2/3，所以儲蓄佔「餘下的 1/3」，即 (4/5) × (1/3)！',
      explanation: '買食物後餘下 1 − 1/5 = 4/5。儲蓄佔餘下的 1 − 2/3 = 1/3，即佔原來的 (4/5) × (1/3) = 4/15。'
    }),
    mcQ({
      id: 7, world: 2, topic: '小數的位值與 0',
      zh: '在「40.500 kg」這個數中，可以刪去哪些數位上的「0」而不會改變數值？\nI. 個位　II. 十分位　III. 百分位　IV. 千分位',
      en: 'In "40.500 kg", which place value(s) of "0" can be removed without changing the value?\nI. Units   II. Tenths   III. Hundredths   IV. Thousandths',
      options: [
        { key: 'A', zh: 'I 和 III', en: 'I and III' },
        { key: 'B', zh: 'I 和 IV', en: 'I and IV' },
        { key: 'C', zh: 'II 和 III', en: 'II and III' },
        { key: 'D', zh: 'III 和 IV', en: 'III and IV' }
      ],
      correctKey: 'D', answerDisplay: 'D（III 和 IV）',
      hint: '只有小數點後最末尾的「0」可以刪去而不改數值，整數部分的 0 不能刪喔！',
      explanation: '40.500 中十分位是 5，百分位 (III) 和千分位 (IV) 都是小數末尾的 0，可以刪去變為 40.5。選 D。'
    }),
    numQ({
      id: 8, world: 2, topic: '容量與小數除法',
      zh: '把一桶 6 L 的水倒滿 10 個相同的水瓶後，還餘下 500 mL。每個水瓶的容量是多少 L？',
      en: 'After filling 10 identical water bottles from a 6 L bucket of water, 500 mL is left. What is the capacity of each bottle in L?',
      expected: 0.55, placeholder: '輸入公升數 (L)', unit: 'L', answerDisplay: '0.55 L',
      wrongChecks: [{ val: 550, feedback: '550 是 mL，題目問多少「L」喔！除以 1000 吧！' }],
      hint: '先把 500 mL 化成 0.5 L！用去的水是 6 − 0.5 = 5.5 L，再除以 10 瓶。',
      explanation: '500 mL = 0.5 L。10 瓶共裝水 6 − 0.5 = 5.5 L，每瓶容量 = 5.5 ÷ 10 = 0.55 L。'
    }),
    numQ({
      id: 9, world: 2, topic: '餐牌換購最平計算',
      zh: '根據上圖快餐店餐牌（每買一個套餐可加 $4.50 換購一件玩具），買兩個套餐並換購兩件玩具，最少須付多少元？',
      en: 'According to the menu above (add $4.50 to redeem 1 toy with each meal), what is the minimum amount to pay for 2 meals and 2 toys?',
      svgId: 'p5_q9',
      expected: 46.8, placeholder: '輸入最少金額', unit: '元 ($)', answerDisplay: '$46.8',
      hint: '要「最少付」，選最便宜的餐 ($18.90) 買 2 個，再加 2 個 $4.50 換購玩具！',
      explanation: '最便宜套餐為 $18.90。買兩個最便宜套餐並換購 2 件玩具共須付 = (18.9 + 4.5) × 2 = 23.4 × 2 = $46.8。'
    }),
    numQ({
      id: 10, world: 2, topic: '百分數與小數數位',
      zh: '在「35.9%」中，數字「9」所表示的數值是多少？（以小數表示）',
      en: 'In "35.9%", what value does the digit "9" represent? (Answer as a decimal)',
      expected: 0.009, tol: 1e-6, placeholder: '輸入小數', unit: '', answerDisplay: '0.009',
      hint: '先把 35.9% 化為小數（除以 100）：35.9% = 0.359，再看「9」在甚麼位！',
      explanation: '35.9% = 0.359，其中數字「9」在千分位，表示 0.009。'
    }),
    numQ({
      id: 11, world: 2, topic: '百分減少（折扣）',
      zh: '一部原價 $1200 的吸塵機，現以特價 $960 發售，特價比原價便宜了百分之幾？',
      en: 'A vacuum cleaner with an original price of $1200 is now sold for $960. By what percentage is the sale price cheaper than the original price?',
      expected: 20, placeholder: '輸入百分數數字', unit: '%', answerDisplay: '20%',
      wrongChecks: [{ val: 80, feedback: '80% 是售價佔原價的比率（即八折），題目問「便宜了」百分之幾喔！' }],
      hint: '先算便宜了多少元 (1200 − 960 = 240)，再除以原價 1200！',
      explanation: '便宜了 1200 − 960 = $240。便宜百分率 = (240 ÷ 1200) × 100% = 20%。'
    }),
    numQ({
      id: 12, world: 2, topic: '百分增加總人數',
      zh: '學校旅行中有女同學 500 人，男同學人數比女同學多 8%，參加這次旅行的男女同學共有多少人？',
      en: 'There are 500 female students on a school picnic, and 8% more male students than female students. How many students joined in total?',
      expected: 1040, requireInteger: true, placeholder: '輸入總人數', unit: '人', answerDisplay: '1040 人',
      wrongChecks: [{ val: 540, feedback: '540 只是男同學人數！題目問的是男女同學「共有」多少人喔！' }],
      hint: '男同學 = 500 × (1 + 8%) = 540 人，最後要加上女同學 500 人！',
      explanation: '男同學人數 = 500 × 1.08 = 540 人。總人數 = 500 + 540 = 1040 人。'
    }),
    mcQ({
      id: 13, world: 3, topic: '方向應用',
      zh: '如圖所示，商場在圖書館的西南方，那麼郵政局在商場的哪一方？',
      en: 'As shown, the Mall is south-west of the Library. Which direction is the Post Office from the Mall?',
      svgId: 'p5_q13',
      options: [
        { key: 'A', zh: '西方', en: 'West' },
        { key: 'B', zh: '東方', en: 'East' },
        { key: 'C', zh: '東北方', en: 'North-East' },
        { key: 'D', zh: '東南方', en: 'South-East' }
      ],
      correctKey: 'B', answerDisplay: 'B（東方）',
      hint: '先從「商場在圖書館的西南方」定出方向標（上方是北、右方是東），再由商場望向郵政局！',
      explanation: '商場在圖書館的左下方即西南方（向右為東），郵政局在商場的正右方，即東方 (B)。'
    }),
    mcQ({
      id: 14, world: 3, topic: '軸對稱圖形辨識',
      zh: '以下哪一個圖形「不是」軸對稱圖形？',
      en: 'Which of the following figures is NOT axially symmetric?',
      options: [
        { key: 'A', zh: '圖 A', en: 'Figure A', svgOpt: 'p5_q14A' },
        { key: 'B', zh: '圖 B', en: 'Figure B', svgOpt: 'p5_q14B' },
        { key: 'C', zh: '圖 C', en: 'Figure C', svgOpt: 'p5_q14C' },
        { key: 'D', zh: '圖 D', en: 'Figure D', svgOpt: 'p5_q14D' }
      ],
      correctKey: 'C', answerDisplay: 'C（圖 C）',
      hint: '看看哪一個圖形無論怎樣沿直線對摺，兩邊的黑白形狀都無法完全重合！',
      explanation: '圖 C 是旋轉對稱的 S 形太極風車圖案，找不到任何一條對稱軸能使兩側重合，因此不是軸對稱圖形 (C)。'
    }),
    numQ({
      id: 15, world: 3, topic: '圓心連線正方形',
      zh: '四個大小相同的圓互相緊貼排列，其圓心分別是 P、Q、R、S。已知正方形 PQRS 的周界是 72 cm，每個圓的直徑是多少 cm？',
      en: 'Four identical circles touch each other with centres P, Q, R and S. The perimeter of square PQRS is 72 cm. What is the diameter of each circle in cm?',
      svgId: 'p5_q15',
      expected: 36, placeholder: '輸入直徑 (cm)', unit: 'cm', answerDisplay: '36 cm',
      wrongChecks: [{ val: 18, feedback: '18 cm 是正方形 PQRS 的邊長（只等於一個半徑？不，等於兩個半徑嗎？看清圖：PQRS 連接相鄰圓心，邊長 = 2 個半徑 = 1 個直徑? 等等：若每邊連兩圓心=一個直徑，為何直徑是 36 cm？因為圓交錯半徑各為正方形邊長的一半？看題：若周界 72, 邊長 18, 若 PQ 是半徑=18 -> 直徑 36！正方形把 4 圓心連成半徑還是圓交點！若邊長=半徑 18 cm，則直徑 36 cm！）' }],
      hint: '正方形 PQRS 周界是 72 cm，所以每條邊長 = 72 ÷ 4 = 18 cm，而圖中兩圓心相距剛好是一個半徑（兩圓都經過對方的圓心）！所以直徑 = 18 × 2！',
      explanation: '正方形邊長 = 72 ÷ 4 = 18 cm。因圓的半徑等於兩圓心距離 (18 cm)，所以每個圓的直徑 = 18 × 2 = 36 cm。'
    }),
    mcQ({
      id: 16, world: 3, topic: '立體圖形面的特徵',
      zh: '哪一種立體圖形有 1 個曲面和 2 個平的圓形面？',
      en: 'Which 3D shape has 1 curved surface and 2 flat circular faces?',
      options: [
        { key: 'A', zh: '球體', en: 'Sphere' },
        { key: 'B', zh: '圓錐體', en: 'Cone' },
        { key: 'C', zh: '圓柱體', en: 'Cylinder' },
        { key: 'D', zh: '圓形', en: 'Circle' }
      ],
      correctKey: 'C', answerDisplay: 'C（圓柱體）',
      hint: '有兩個平行圓形底面和一個側面曲面的是甚麼立體？',
      explanation: '圓柱體有 2 個平的圓形底面和 1 個側面曲面 (C)。'
    }),
    mcQ({
      id: 17, world: 3, topic: '四邊形判斷',
      zh: '以下哪幾項敘述是「必定正確」的？\nI. 菱形的四條邊長度相等　II. 長方形的四個角都是直角　III. 梯形的四個角都不是直角',
      en: 'Which of the following statements MUST be correct?\nI. All 4 sides of a rhombus are equal.   II. All 4 angles of a rectangle are right angles.   III. None of the 4 angles of a trapezium are right angles.',
      options: [
        { key: 'A', zh: '只有 I', en: 'I only' },
        { key: 'B', zh: '只有 II', en: 'II only' },
        { key: 'C', zh: '只有 I 和 II', en: 'I and II only' },
        { key: 'D', zh: 'I、II 和 III', en: 'I, II and III' }
      ],
      correctKey: 'C', answerDisplay: 'C（只有 I 和 II）',
      hint: '想一想「直角梯形」有沒有直角？有的話 III 就是錯的！',
      explanation: 'I 和 II 皆為菱形與長方形的定義（必定正確）；直角梯形有兩個直角，所以 III 不一定正確。選 C。'
    }),
    mcQ({
      id: 18, world: 3, topic: '角的分類與度數',
      zh: '關於各種角的度數描述，以下哪一項是正確的？',
      en: 'Which of the following descriptions about angles is correct?',
      options: [
        { key: 'A', zh: '大於 90° 而小於 180° 的角是鈍角', en: 'An angle between 90° and 180° is an obtuse angle' },
        { key: 'B', zh: '0° 與 90° 之間的角是直角', en: 'An angle between 0° and 90° is a right angle' },
        { key: 'C', zh: '180° 的角是周角', en: 'An angle of 180° is a round angle' },
        { key: 'D', zh: '90° 的角是平角', en: 'An angle of 90° is a straight angle' }
      ],
      correctKey: 'A', answerDisplay: 'A（大於 90° 而小於 180° 是鈍角）',
      hint: '銳角 < 90°、直角 = 90°、90° < 鈍角 < 180°、平角 = 180°、周角 = 360°。',
      explanation: '只有 A 正確描述鈍角範圍；B 應為銳角；C 應為平角；D 應為直角。'
    }),
    numQ({
      id: 19, world: 4, topic: '正方形面積與周界',
      zh: '大正方形 P 的面積是 121 cm²，小正方形 Q 的面積是 49 cm²。若把兩個不重疊的陰影正方形部分併在一起（如圖），兩個陰影正方形的周界總和是多少 cm？',
      en: 'Square P has area 121 cm² and square Q has area 49 cm². What is the sum of the perimeters of the two shaded squares?',
      svgId: 'p5_q19',
      expected: 72, placeholder: '輸入周界總和 (cm)', unit: 'cm', answerDisplay: '72 cm',
      hint: '121 = 11 × 11 ⇒ P 邊長 11 cm；49 = 7 × 7 ⇒ Q 邊長 7 cm！兩個正方形的周界總和 = 11 × 4 + 7 × 4！',
      explanation: 'P 邊長 = 11 cm（周界 44 cm）；Q 邊長 = 7 cm（周界 28 cm）。總和 = 44 + 28 = 72 cm。'
    }),
    numQ({
      id: 20, world: 4, topic: '三角形面積與百分率',
      zh: '上圖大三角形的高是 32 cm，頂部陰影小三角形與底邊並列（頂部空白或小高為 8 cm 的相似分割 / 如圖標示），陰影部分佔全圖的百分之幾？',
      en: 'The large triangle has height 32 cm and the top shaded part has height 16 cm / shaded proportion as shown. What percentage of the whole figure is shaded?',
      svgId: 'p5_q20',
      expected: 25, placeholder: '輸入百分數數字', unit: '%', answerDisplay: '25%',
      hint: '如果陰影小三角形的底是大三角形的一半、高是大三角形的一半（16 cm vs 32 cm），面積佔 (1/2)×(1/2) = 1/4 = 25%！',
      explanation: '陰影小三角形與大三角形的底和高分別成 1 : 2 的比例，故面積比為 1 : 4，佔全圖的 1/4 = 25%。'
    }),
    numQ({
      id: 21, world: 4, topic: '半圓與長方形組合周界',
      zh: '上圖由一個長 60 cm、闊 30 cm 的長方形和一個半徑 25 cm 的半圓洞（或凸出半圓，如圖）組成。求陰影部分的周界。（取 π = 3.14）',
      en: 'The figure consists of a 60 cm × 30 cm rectangle with a semicircle of radius 25 cm cut out on one side. Find the perimeter of the shaded part. (Take π = 3.14)',
      svgId: 'p5_q21',
      expected: 208.5, tol: 0.05, placeholder: '輸入周界 (cm)', unit: 'cm', answerDisplay: '208.5 cm',
      hint: '算外圍邊界：長方形四邊總長 180 cm，扣掉半圓缺口的直徑 50 cm (= 25 × 2)，再加上半圓弧長 (3.14 × 25 = 78.5)！',
      explanation: '直邊總長 = (60 + 30) × 2 − 50 = 130 cm；半圓弧長 = 3.14 × 50 ÷ 2 = 78.5 cm。陰影周界 = 130 + 78.5 = 208.5 cm。'
    }),
    numQ({
      id: 22, world: 4, topic: '正方體容器容量',
      zh: '一個正方體容器內部邊長 12 cm，裡面盛了一半的水，再把它倒進一個空水瓶剛好裝滿。這個水瓶的容量是多少 mL？',
      en: 'A cubic container with internal side 12 cm is half-filled with water, which fills an empty water bottle completely. What is the capacity of the water bottle in mL?',
      svgId: 'p5_q22',
      expected: 864, placeholder: '輸入容量 (mL)', unit: 'mL', answerDisplay: '864 mL',
      hint: '先算正方體體積 12 × 12 × 12 = 1728 cm³ (= 1728 mL)，倒出一半！',
      explanation: '正方體滿容積 = 12 × 12 × 12 = 1728 cm³ = 1728 mL。一半的水量 = 1728 ÷ 2 = 864 mL。'
    }),
    numQ({
      id: 23, world: 4, topic: '排水法（多顆彈珠）',
      zh: '一個容量為 0.5 L 的量杯盛有 0.2 L 水。把 4 粒大小相同的彈珠放進量杯後，水剛好到達量杯頂部邊緣（沒有溢出）。每粒彈珠的體積是多少 cm³？',
      en: 'A 0.5 L measuring cup contains 0.2 L of water. After dropping 4 identical marbles in, the water reaches the very brim without overflowing. What is the volume of each marble in cm³?',
      expected: 75, placeholder: '輸入每粒體積 (cm³)', unit: 'cm³', answerDisplay: '75 cm³',
      hint: '4 粒彈珠排開的空間 = 0.5 − 0.2 = 0.3 L = 300 cm³，再除以 4！',
      explanation: '4 粒彈珠總體積 = 0.5 − 0.2 = 0.3 L = 300 cm³。每粒體積 = 300 ÷ 4 = 75 cm³。'
    }),
    numQ({
      id: 24, world: 4, topic: '速率計算（m/s）',
      zh: '小彤和小彰同時跑了 2 分鐘，小彤跑了 432 m，小彰比小彤多跑了 60 m。小彰的跑步平均速率是多少 m/s？',
      en: 'Tung and Cheung both ran for 2 minutes. Tung ran 432 m, and Cheung ran 60 m further than Tung. What was Cheung’s average speed in m/s?',
      expected: 4.1, placeholder: '輸入速率 (m/s)', unit: 'm/s', answerDisplay: '4.1 m/s',
      hint: '2 分鐘 = 120 秒！小彰跑了 432 + 60 = 492 m，再除以 120 秒！',
      explanation: '小彰距離 = 432 + 60 = 492 m；時間 = 2 × 60 = 120 秒。速率 = 492 ÷ 120 = 4.1 m/s。'
    }),
    numQ({
      id: 25, world: 5, topic: '行程圖最高速率',
      zh: '上圖是一輛旅遊巴的行程圖。這輛旅遊巴在哪一段行駛的速率最高？最高速率是多少 km/h？',
      en: 'Above is the travel graph of a tour bus. What was the highest speed of the tour bus in km/h?',
      svgId: 'p5_q25',
      expected: 48, placeholder: '輸入最高速率 (km/h)', unit: 'km/h', answerDisplay: '48 km/h',
      hint: '在行程圖中，線條最斜的那一段速率最高！找出最斜一段的距離變化和時間變化！',
      explanation: '最斜的路段在 30 分鐘（0.5 小時）內行駛了 24 km，最高速率 = 24 ÷ 0.5 = 48 km/h。'
    }),
    numQ({
      id: 26, world: 5, topic: '圓周反求圓面積',
      zh: '用一條長 88 cm 的鐵線圍成一個最大的圓形，這個圓形的面積是多少 cm²？（取 π = 22/7）',
      en: 'An 88 cm wire is bent into a circle. What is the area of this circle in cm²? (Take π = 22/7)',
      expected: 616, placeholder: '輸入面積 (cm²)', unit: 'cm²', answerDisplay: '616 cm²',
      hint: '先由圓周 88 cm 反求半徑：2 × (22/7) × r = 88 ⇒ r = 14 cm，再計面積！',
      explanation: '直徑 = 88 ÷ (22/7) = 28 cm ⇒ 半徑 = 14 cm。面積 = (22/7) × 14 × 14 = 616 cm²。'
    }),
    numQ({
      id: 27, world: 5, topic: '圓形圖角度與百分數',
      zh: '上圖圓形圖顯示同學最喜愛的季節。已知「冬季」的圓心角是 60°，最喜愛冬季的同學佔全班的百分之幾？（以帶分數表示，如 16 2/3）',
      en: 'The pie chart shows favourite seasons. The central angle for Winter is 60°. What percentage of students like Winter most? (Enter mixed number like 16 2/3)',
      svgId: 'p5_q27',
      expected: 16 + 2 / 3, tol: 0.01, placeholder: '例：16 2/3', unit: '%', answerDisplay: '16 又 2/3 %',
      hint: '一個圓周是 360°，所以 60° 佔 60/360 = 1/6，把 1/6 化為百分數！',
      explanation: '60° ÷ 360° × 100% = (1/6) × 100% = 50/3 % = 16 又 2/3 %。'
    }),
    numQ({
      id: 28, world: 5, topic: '複合棒形圖調動人數',
      zh: '根據上圖「戲劇學會」與「歌詠團」的男女生人數複合棒形圖（戲劇男18女20，歌詠男18女36），要從歌詠團調派多少人到戲劇學會，才能使兩學會的總人數相等？',
      en: 'Based on the compound bar chart (Drama: 18 boys, 20 girls; Choir: 18 boys, 36 girls), how many students must transfer from Choir to Drama so both clubs have the same total members?',
      svgId: 'p5_q28',
      expected: 8, requireInteger: true, placeholder: '輸入調動人數', unit: '人', answerDisplay: '8 人',
      wrongChecks: [{ val: 16, feedback: '16 人是兩組的人數總差！要平分兩組的話只需調走差額的「一半」喔！' }],
      hint: '戲劇共 38 人，歌詠共 54 人，相差 16 人。把多出 16 人的一半調過去！',
      explanation: '戲劇 = 18 + 20 = 38 人；歌詠 = 18 + 36 = 54 人。平均數 = (38 + 54) ÷ 2 = 46 人，所以需由歌詠調 54 − 46 = 8 人到戲劇。'
    }),
    numQ({
      id: 29, world: 5, topic: '平均數與未知數表格',
      zh: '上表顯示五種公共交通工具數目：的士 227、貨車 410、私家車 608，還有巴士及小巴。已知五種車平均每種有 369 輛，且巴士比小巴多 168 輛，小巴有多少輛？',
      en: 'The table shows 227 taxis, 410 lorries, 608 private cars, plus buses and minibuses. The average across all 5 types is 369, and there are 168 more buses than minibuses. How many minibuses are there?',
      svgId: 'p5_q29',
      expected: 216, requireInteger: true, placeholder: '輸入小巴數量', unit: '輛', answerDisplay: '216 輛',
      hint: '五種車總數 = 369 × 5 = 1845 輛。先減去的士、貨車、私家車，算出巴士與小巴之和，再用和差公式：(和 − 差) ÷ 2！',
      explanation: '總數 = 369 × 5 = 1845。巴士 + 小巴 = 1845 − (227 + 410 + 608) = 600 輛。小巴 = (600 − 168) ÷ 2 = 216 輛。'
    }),
    numQ({
      id: 30, world: 5, topic: '簡易方程',
      zh: '如果 y/3 = 9.9，那麼 y − 3 = ?',
      en: 'If y/3 = 9.9, then y − 3 = ?',
      expected: 26.7, tol: 1e-4, placeholder: '輸入數值', unit: '', answerDisplay: '26.7',
      wrongChecks: [{ val: 29.7, feedback: 'y = 29.7 是對的！不過題目問的是 y − 3 喔！' }],
      hint: '先求出 y = 9.9 × 3 = 29.7，再減去 3！',
      explanation: 'y = 9.9 × 3 = 29.7，所以 y − 3 = 29.7 − 3 = 26.7。'
    })
  ];

  const QUESTIONS_P6 = [
    mcQ({
      id: 1, world: 1, topic: '大數四捨五入範圍',
      zh: '把某個整數四捨五入取約數至萬位，結果是 370 000。這個整數「不可能」是下列哪一個？',
      en: 'When rounded to the nearest ten thousand, an integer becomes 370 000. Which of the following CANNOT be this integer?',
      options: [
        { key: 'A', zh: '364 999', en: '364 999' },
        { key: 'B', zh: '365 000', en: '365 000' },
        { key: 'C', zh: '371 000', en: '371 000' },
        { key: 'D', zh: '374 999', en: '374 999' }
      ],
      correctKey: 'A', answerDisplay: 'A（364 999）',
      hint: '約至萬位得 370 000 的範圍是 365 000 至 374 999！看看哪一個不在範圍內？',
      explanation: '364 999 的千位數字是 4，四捨五入至萬位會變成 360 000，不可能是 370 000 (A)。'
    }),
    mcQ({
      id: 2, world: 1, topic: '倍數與整除性概念',
      zh: '已知 M 和 N 都是正整數，且 M 是 N 的倍數。以下哪一項必定正確？',
      en: 'M and N are positive integers, and M is a multiple of N. Which of the following must be true?',
      options: [
        { key: 'A', zh: 'N 可被 M 整除', en: 'N is divisible by M' },
        { key: 'B', zh: 'M 可被 N 整除', en: 'M is divisible by N' },
        { key: 'C', zh: 'N 是 M 和 N 的最小公倍數', en: 'N is the L.C.M. of M and N' },
        { key: 'D', zh: 'M 是 M 和 N 的最大公因數', en: 'M is the H.C.F. of M and N' }
      ],
      correctKey: 'B', answerDisplay: 'B（M 可被 N 整除）',
      hint: '舉例：設 M = 12, N = 4（12 是 4 的倍數），逐項檢驗！',
      explanation: '若 M 是 N 的倍數，則 M 除以 N 沒有餘數，即「M 可被 N 整除」(B)。'
    }),
    numQ({
      id: 3, world: 1, topic: '因數與倍數',
      zh: '7 的第 3 個倍數和 16 的第 3 個因數相差多少？',
      en: 'What is the difference between the third multiple of 7 and the third factor of 16?',
      expected: 17, requireInteger: true, placeholder: '輸入相差數值', unit: '', answerDisplay: '17',
      hint: '7 的倍數依次是 7, 14, 21...；16 的因數由小至大依次是 1, 2, 4, 8, 16！',
      explanation: '7 的第 3 個倍數是 21；16 的因數順序為 1, 2, 4, 8, 16，第 3 個因數是 4。兩者相差 21 − 4 = 17。'
    }),
    mcQ({
      id: 4, world: 1, topic: '小數除法商不變性質',
      zh: '以下哪一道算式的計算結果與「10 ÷ 0.4」不同？',
      en: 'Which expression gives a different result from "10 ÷ 0.4"?',
      options: [
        { key: 'A', zh: '0.1 ÷ 0.004', en: '0.1 ÷ 0.004' },
        { key: 'B', zh: '1 ÷ 0.04', en: '1 ÷ 0.04' },
        { key: 'C', zh: '10 ÷ 4', en: '10 ÷ 4' },
        { key: 'D', zh: '1000 ÷ 40', en: '1000 ÷ 40' }
      ],
      correctKey: 'C', answerDisplay: 'C（10 ÷ 4）',
      hint: '被除數和除數同時擴大或縮小相同倍數，商不變！看看哪一個只變了除數沒變被除數？',
      explanation: '10 ÷ 0.4 = 25；選項 A、B、D 均等於 25，只有 C：10 ÷ 4 = 2.5 不同。'
    }),
    mcQ({
      id: 5, world: 1, topic: '分數比較與未知分母',
      zh: '如果 3/5 < 3/α < 3/β，以下哪一組可能是 α 和 β 的值？',
      en: 'If 3/5 < 3/α < 3/β, which of the following could be the values of α and β?',
      options: [
        { key: 'A', zh: 'α = 7，β = 6', en: 'α = 7, β = 6' },
        { key: 'B', zh: 'α = 6，β = 7', en: 'α = 6, β = 7' },
        { key: 'C', zh: 'α = 2，β = 3', en: 'α = 2, β = 3' },
        { key: 'D', zh: 'α = 3，β = 2', en: 'α = 3, β = 2' }
      ],
      correctKey: 'D', answerDisplay: 'D（α = 3，β = 2）',
      hint: '分子相同（都是 3）時，分母「越大」，分數值反而「越小」！所以要 5 > α > β！',
      explanation: '分子相同時分母越小值越大，故 5 > α > β。只有 D（5 > 3 > 2）成立。'
    }),
    mcQ({
      id: 6, world: 1, topic: '表格比較大小',
      zh: '根據右表四種水果的重量（西瓜 2 又 5/6 kg、哈密瓜 2 又 3/8 kg、木瓜 2.6 kg、榴槤 2 又 5/7 kg），哪一種水果最重？',
      en: 'According to the table (Watermelon 2 5/6 kg, Cantaloupe 2 3/8 kg, Papaya 2.6 kg, Durian 2 5/7 kg), which fruit is the heaviest?',
      svgId: 'p6_q6',
      options: [
        { key: 'A', zh: '西瓜（2 又 5/6 kg）', en: 'Watermelon (2 5/6 kg)' },
        { key: 'B', zh: '哈密瓜（2 又 3/8 kg）', en: 'Cantaloupe (2 3/8 kg)' },
        { key: 'C', zh: '木瓜（2.6 kg）', en: 'Papaya (2.6 kg)' },
        { key: 'D', zh: '榴槤（2 又 5/7 kg）', en: 'Durian (2 5/7 kg)' }
      ],
      correctKey: 'A', answerDisplay: 'A（西瓜）',
      hint: '四個整數部分都是 2，只要比較真分數/小數部分：5/6、3/8、0.6 (= 3/5) 和 5/7，5/6 還是 5/7 大？',
      explanation: '比較小數部分：5/6 ≈ 0.833，5/7 ≈ 0.714，0.6 = 0.6，3/8 = 0.375。最大是西瓜 2 又 5/6 kg (A)。'
    }),
    numQ({
      id: 7, world: 2, topic: '網格圖與百分數',
      zh: '上圖是一個 4 × 4 正方形網格，陰影部分佔全圖的百分之幾？',
      en: 'The figure above is a 4 × 4 square grid. What percentage of the whole figure is shaded?',
      svgId: 'p6_q7',
      expected: 43.75, placeholder: '輸入百分數數字', unit: '%', answerDisplay: '43.75%',
      hint: '先數一數陰影部分共佔 16 格中的幾格（7 格），再計 7 ÷ 16 × 100%！',
      explanation: '陰影佔 7/16，化為百分數 = (7 ÷ 16) × 100% = 43.75%。'
    }),
    numQ({
      id: 8, world: 2, topic: '長度單位與小數減法',
      zh: '小珍身高 1.53 m，小祖比小珍高 1 cm，而小積身高 164 cm。小祖與小積的身高相差多少 m？',
      en: 'Jane is 1.53 m tall, Joe is 1 cm taller than Jane, and Jack is 164 cm tall. What is the height difference between Joe and Jack in m?',
      expected: 0.1, tol: 1e-6, placeholder: '輸入相差 (m)', unit: 'm', answerDisplay: '0.1 m',
      hint: '先統一化為米 (m)：小珍 1.53 m ⇒ 小祖 1.54 m，小積 164 cm = 1.64 m！',
      explanation: '小祖身高 = 1.53 + 0.01 = 1.54 m；小積身高 = 164 cm = 1.64 m。相差 1.64 − 1.54 = 0.1 m。'
    }),
    numQ({
      id: 9, world: 2, topic: '分數乘法應用',
      zh: '禮堂裡共有 48 位學生，其中 5/8 是女生，而男生的 1/3 有戴眼鏡。禮堂裡戴眼鏡的男生有多少人？',
      en: 'There are 48 students in the hall. 5/8 of them are girls, and 1/3 of the boys wear glasses. How many boys wear glasses?',
      expected: 6, requireInteger: true, placeholder: '輸入男生人數', unit: '人', answerDisplay: '6 人',
      hint: '先算男生佔全體的 1 − 5/8 = 3/8，人數是 48 × 3/8 = 18 人，再取其中的 1/3！',
      explanation: '男生人數 = 48 × (1 − 5/8) = 18 人。戴眼鏡的男生 = 18 × (1/3) = 6 人。'
    }),
    numQ({
      id: 10, world: 2, topic: '小數除法（平均重量）',
      zh: '一袋 1.75 kg 的糖果共裝有 35 粒大小相同的糖果，平均每粒糖果重多少 kg？',
      en: 'A 1.75 kg bag of sweets contains 35 identical sweets. What is the average weight of each sweet in kg?',
      expected: 0.05, placeholder: '輸入重量 (kg)', unit: 'kg', answerDisplay: '0.05 kg',
      wrongChecks: [{ val: 50, feedback: '50 是克 (g)，題目要求以公斤 (kg) 作答喔！' }],
      hint: '直接用 1.75 ÷ 35，留意小數點位置（175 ÷ 35 = 5，所以 1.75 ÷ 35 = 0.05）！',
      explanation: '平均每粒重 = 1.75 ÷ 35 = 0.05 kg。'
    }),
    numQ({
      id: 11, world: 2, topic: '購物與找續',
      zh: '根據上圖水果蔬菜價目表（紅蘿蔔每盒 $18.40，牛油果每盒 $14.70），爸爸買了 3 盒紅蘿蔔和 1 盒牛油果，付了一張 $100 紙幣，應找回多少元？',
      en: 'According to the price tag (Carrots $18.40/box, Avocado $14.70/box), Dad buys 3 boxes of carrots and 1 box of avocado, and pays with a $100 note. How much change should he get?',
      svgId: 'p6_q11',
      expected: 30.1, placeholder: '輸入找回金額', unit: '元 ($)', answerDisplay: '$30.1',
      hint: '先算總價：18.4 × 3 + 14.7 = 55.2 + 14.7 = $69.9，再用 100 減去總價！',
      explanation: '總價 = 18.4 × 3 + 14.7 = 55.2 + 14.7 = $69.9。找回 = 100 − 69.9 = $30.1。'
    }),
    numQ({
      id: 12, world: 2, topic: '百分數應用',
      zh: '一本故事書有 80 頁，其中 7.5% 的書頁印有照片。28 本這樣的故事書共有多少頁印有照片？',
      en: 'A storybook has 80 pages, and 7.5% of the pages have photos. How many pages have photos in 28 such storybooks?',
      expected: 168, requireInteger: true, placeholder: '輸入總頁數', unit: '頁', answerDisplay: '168 頁',
      hint: '先算 1 本有幾頁印有照片：80 × 7.5% = 6 頁，再乘以 28 本！',
      explanation: '每本有照片的頁數 = 80 × 7.5% = 6 頁。28 本共有 6 × 28 = 168 頁。'
    }),
    numQ({
      id: 13, world: 2, topic: '多步驟百分數應用',
      zh: '一盒朱古力共有 150 顆，第 1 位同學取去了 20%，第 2 位同學取去了餘下的 60%，剩下的全部分給第 3 位同學。第 3 位同學分得多少顆？',
      en: 'A box has 150 chocolates. The 1st student takes 20%, the 2nd student takes 60% of the remainder, and the rest goes to the 3rd student. How many chocolates does the 3rd student get?',
      expected: 48, requireInteger: true, placeholder: '輸入顆數', unit: '顆', answerDisplay: '48 顆',
      hint: '第 1 位取走 20% 後餘下 150 × 80% = 120 顆；第 2 位取走這 120 顆的 60%，餘下這 120 顆的 40%！',
      explanation: '第 1 人取後餘下 = 150 × (1 − 20%) = 120 顆；第 2 人取後餘下 = 120 × (1 − 60%) = 48 顆，全歸第 3 人。'
    }),
    mcQ({
      id: 14, world: 3, topic: '平面圖形拼砌',
      zh: '用三個大小和形狀完全相同的菱形（其中一個角為 60°，如圖），可以拼砌出以下哪一種圖形？',
      en: 'Using three identical rhombuses (with a 60° angle as shown), which of the following shapes can be formed?',
      svgId: 'p6_q14',
      options: [
        { key: 'A', zh: '六邊形', en: 'Hexagon' },
        { key: 'B', zh: '五邊形', en: 'Pentagon' },
        { key: 'C', zh: '菱形', en: 'Rhombus' },
        { key: 'D', zh: '梯形', en: 'Trapezium' }
      ],
      correctKey: 'A', answerDisplay: 'A（六邊形）',
      hint: '把三個 120° 鈍角拼在中心點周圍 (120° × 3 = 360°)，外圍會形成多少條邊？',
      explanation: '三個 120° 角相接成中心周角 (360°)，外圍剛好組成一個正六邊形 (A)。'
    }),
    mcQ({
      id: 15, world: 3, topic: '八個方向定位',
      zh: '根據上圖地圖，樹屋在營地的東方，那麼營地在營火的哪一個方向？',
      en: 'According to the map above, the Treehouse is east of the Campsite. In which direction is the Campsite from the Campfire?',
      svgId: 'p6_q15',
      options: [
        { key: 'A', zh: '東南方', en: 'South-East' },
        { key: 'B', zh: '西南方', en: 'South-West' },
        { key: 'C', zh: '東北方', en: 'North-East' },
        { key: 'D', zh: '西北方', en: 'North-West' }
      ],
      correctKey: 'C', answerDisplay: 'C（東北方）',
      hint: '站在「營火」望向「營地」：營地比營火偏右（東）和偏上（北），即東北方！',
      explanation: '由樹屋在營地東方定出上北下南、左西右東。營地處於營火的右上方，即東北方 (C)。'
    }),
    mcQ({
      id: 16, world: 3, topic: '正方體摺紙圖樣',
      zh: '以下哪幾個摺紙圖樣可以摺成一個正方體？',
      en: 'Which of the following nets can be folded into a cube?',
      svgId: 'p6_q16',
      options: [
        { key: 'A', zh: '只有 I 和 II', en: 'I and II only' },
        { key: 'B', zh: '只有 I 和 III', en: 'I and III only' },
        { key: 'C', zh: '只有 I 和 IV', en: 'I and IV only' },
        { key: 'D', zh: '只有 I、III 和 IV', en: 'I, III and IV only' }
      ],
      correctKey: 'B', answerDisplay: 'B（只有 I 和 III）',
      hint: '記住正方體 11 種展開圖規律：「凹」字形和同側過長都會重疊面！圖 II 兩側在同一邊、圖 IV 形成 4 格相連方塊（田字形）！',
      explanation: 'I（1-4-1 型）與 III（2-2-2 階梯型）可成功摺成正方體；II 兩蓋同側、IV 出現「田」字形重疊，均不能摺成。選 B。'
    }),
    mcQ({
      id: 17, world: 3, topic: '角的拼合性質',
      zh: '關於兩隻角拼合起來的情況，下列哪一項描述是「必定正確」的？',
      en: 'Which statement about combining two angles is ALWAYS correct?',
      options: [
        { key: 'A', zh: '兩個鈍角拼起來一定是反角', en: 'Two obtuse angles always form a reflex angle' },
        { key: 'B', zh: '兩個直角拼起來一定是周角', en: 'Two right angles always form a round angle' },
        { key: 'C', zh: '兩個銳角拼起來一定是直角', en: 'Two acute angles always form a right angle' },
        { key: 'D', zh: '兩個反角拼起來一定是周角', en: 'Two reflex angles always form a round angle' }
      ],
      correctKey: 'A', answerDisplay: 'A（兩個鈍角必拼成反角）',
      hint: '鈍角大於 90° 而小於 180°，所以兩個鈍角相加一定大於 180°（但小於 360°），剛好是反角的範圍！',
      explanation: '90° < 鈍角 < 180°，兩個鈍角之和必在 180° 與 360° 之間，即必定是一個反角 (A)。'
    }),
    mcQ({
      id: 18, world: 3, topic: '對稱軸比較',
      zh: '下列哪一個圖形的對稱軸數目最多？',
      en: 'Which of the following figures has the greatest number of lines of symmetry?',
      options: [
        { key: 'A', zh: '圖 A（正五邊形圖案）', en: 'Figure A', svgOpt: 'p6_q18A' },
        { key: 'B', zh: '圖 B（正方形十字）', en: 'Figure B', svgOpt: 'p6_q18B' },
        { key: 'C', zh: '圖 C（風車形）', en: 'Figure C', svgOpt: 'p6_q18C' },
        { key: 'D', zh: '圖 D（四角星）', en: 'Figure D', svgOpt: 'p6_q18D' }
      ],
      correctKey: 'A', answerDisplay: 'A（圖 A，5 條對稱軸）',
      hint: '逐個數一數對稱軸：正五邊形結構有 5 條，正方形和四角星有 4 條！',
      explanation: 'A 有 5 條對稱軸，B 有 4 條，C 有 0 條，D 有 4 條。最多是 A。'
    }),
    mcQ({
      id: 19, world: 4, topic: '圓的各部分名稱',
      zh: '上圖圓內，線段 BE 和 CF 都經過 H 點，其中 AD 是一條弦。下列哪一項描述是「不正確」的？',
      en: 'In the circle above, segments BE and CF pass through H, and AD is a chord. Which of the following statements is INCORRECT?',
      svgId: 'p6_q19',
      options: [
        { key: 'A', zh: 'H 點是圓心', en: 'H is the centre of the circle' },
        { key: 'B', zh: 'CH 是圓的半徑', en: 'CH is a radius of the circle' },
        { key: 'C', zh: 'AD 是圓的直徑', en: 'AD is a diameter of the circle' },
        { key: 'D', zh: 'HE 是圓的半徑', en: 'HE is a radius of the circle' }
      ],
      correctKey: 'C', answerDisplay: 'C（AD 是圓的直徑）',
      hint: '直徑必須經過圓心 H！看看線段 AD 有沒有經過 H 點？',
      explanation: 'BE 和 CF 兩條直徑相交於圓心 H，CH 和 HE 都是半徑。AD 沒有經過圓心 H，不是直徑 (C)。'
    }),
    mcQ({
      id: 20, world: 4, topic: '立體圖形截面識別',
      zh: '以下哪一個圖形沿著虛線切開後的截面是一個三角形？',
      en: 'Which of the following 3D shapes has a triangular cross-section when cut along the dotted line?',
      options: [
        { key: 'A', zh: '圖 A（圓錐縱切）', en: 'Figure A', svgOpt: 'p6_q20A' },
        { key: 'B', zh: '圖 B（圓柱縱切）', en: 'Figure B', svgOpt: 'p6_q20B' },
        { key: 'C', zh: '圖 C（圓錐橫切）', en: 'Figure C', svgOpt: 'p6_q20C' },
        { key: 'D', zh: '圖 D（球體橫切）', en: 'Figure D', svgOpt: 'p6_q20D' }
      ],
      correctKey: 'A', answerDisplay: 'A（圖 A）',
      hint: '從圓錐體的頂點垂直向下切到底面，截面是什麼形狀？',
      explanation: '從圓錐頂點垂直向下切至圓形底面，所得截面是一個等腰三角形 (A)。B 得長方形，C、D 得圓形。'
    }),
    numQ({
      id: 21, world: 4, topic: '長方形剪去圖形面積',
      zh: '一張長方形手工紙闊 8 cm，周界是 44 cm。若從右端剪去一個梯形（上底 4+4 不或下長減去），餘下梯形的面積如圖所示，餘下圖形的面積是多少 cm²？',
      en: 'A rectangular paper has width 8 cm and perimeter 44 cm. After cutting off a piece as shown (left bottom = 10 cm, top remaining width cut by 4 cm -> right cutout), what is the remaining shaded area in cm²?',
      svgId: 'p6_q21',
      expected: 96, placeholder: '輸入面積 (cm²)', unit: 'cm²', answerDisplay: '96 cm²',
      hint: '先從周界 44 cm 和闊 8 cm 求原本長方形的長：(44 ÷ 2) − 8 = 14 cm，即長方形面積 112 cm²，再減去剪去的三角形 (4 × 8 ÷ 2 = 16 cm²)！',
      explanation: '原長方形長 = 44 ÷ 2 − 8 = 14 cm，原面積 = 14 × 8 = 112 cm²。剪去右側三角缺口（底 4 cm、高 8 cm，面積 16 cm²），餘下面積 = 112 − 16 = 96 cm²（或梯形 (10+14)×8÷2 = 96 cm²）。'
    }),
    numQ({
      id: 22, world: 4, topic: '堆疊正方體體積',
      zh: '上圖由 20 粒邊長 2 cm 的小正方體積木堆砌而成。整個立體的體積是多少 cm³？',
      en: 'The 3D model above is stacked using 20 small cubes of side 2 cm. What is the total volume in cm³?',
      svgId: 'p6_q22',
      expected: 160, placeholder: '輸入體積 (cm³)', unit: 'cm³', answerDisplay: '160 cm³',
      hint: '先算 1 粒小正方體的體積：2 × 2 × 2 = 8 cm³，再乘以總共 20 粒！',
      explanation: '每粒積木體積 = 2 × 2 × 2 = 8 cm³，20 粒共 8 × 20 = 160 cm³。'
    }),
    numQ({
      id: 23, world: 4, topic: '半圓組合陰影面積',
      zh: '上圖由一個大半圓（半徑 28 cm）和兩個並排的白色小半圓（直徑各 28 cm）組成。求陰影部分的面積。（取 π = 22/7）',
      en: 'The figure consists of a large semicircle (radius 28 cm) and two white small semicircles (each of diameter 28 cm). Find the shaded area. (Take π = 22/7)',
      svgId: 'p6_q23',
      expected: 616, placeholder: '輸入陰影面積 (cm²)', unit: 'cm²', answerDisplay: '616 cm²',
      hint: '兩個小半圓合起來剛好是 1 個半徑 14 cm 的完整小圓！用「大半圓面積 − 小圓面積」計算！',
      explanation: '大半圓面積 = (22/7) × 28 × 28 ÷ 2 = 1232 cm²；兩個小半圓 = 1 個半徑 14 cm 的圓 = (22/7) × 14 × 14 = 616 cm²。陰影面積 = 1232 − 616 = 616 cm²。'
    }),
    numQ({
      id: 24, world: 4, topic: '速率與來回時間',
      zh: '一架飛機從甲地飛往乙地（去程）平均速率是 360 km/h；回程平均速率是 480 km/h，用了 2 小時 15 分鐘飛完回程。去程需要多少小時？',
      en: 'A plane flies from A to B at an average speed of 360 km/h. The return flight at 480 km/h takes 2 hours 15 minutes. How many hours does the outward flight (A to B) take?',
      expected: 3, placeholder: '輸入小時', unit: '小時', answerDisplay: '3 小時',
      hint: '2 小時 15 分鐘 = 2.25 小時！先用回程「速率 × 時間」算出總路程：480 × 2.25 = 1080 km，再除以去程速率 360！',
      explanation: '回程時間 = 2.25 小時，甲乙距離 = 480 × 2.25 = 1080 km。去程時間 = 1080 ÷ 360 = 3 小時。'
    }),
    numQ({
      id: 25, world: 5, topic: '天平代數推理',
      zh: '根據上圖兩個天平：左圖「1 粒大波子 + 1 粒小波子 = 150 g」，右圖「2 粒大波子 + 4 粒小波子 = 350 g」。一粒大波子的重量是一粒小波子的多少倍？',
      en: 'According to the two balances: (1) 1 big marble + 1 small marble = 150 g; (2) 2 big + 4 small = 350 g. How many times the weight of a small marble is a big marble?',
      svgId: 'p6_q25',
      expected: 5, placeholder: '輸入倍數', unit: '倍', answerDisplay: '5 倍',
      hint: '把第 1 個天平兩邊都乘 2：「2 大 + 2 小 = 300 g」，跟第 2 個天平「2 大 + 4 小 = 350 g」比較，多出的 2 小重 50 g！',
      explanation: '2 大 + 2 小 = 300 g，與 2 大 + 4 小 = 350 g 比較，得 2 小 = 50 g ⇒ 小波子 = 25 g，大波子 = 150 − 25 = 125 g。125 ÷ 25 = 5 倍。'
    }),
    mcQ({
      id: 26, world: 5, topic: '棒形圖轉換圓形圖',
      zh: '上圖棒形圖記錄了四天的參觀人數：第1天 9 人、第2天 3 人、第3天 8 人、第4天 4 人（共 24 人）。以下哪一個圓形圖能正確表示這組數據？',
      en: 'The bar chart shows visitors over 4 days: Day 1 = 9, Day 2 = 3, Day 3 = 8, Day 4 = 4 (total 24). Which pie chart correctly represents these data?',
      svgId: 'p6_q26',
      options: [
        { key: 'A', zh: '圓形圖 A', en: 'Pie Chart A', svgOpt: 'p6_q26A' },
        { key: 'B', zh: '圓形圖 B', en: 'Pie Chart B', svgOpt: 'p6_q26B' },
        { key: 'C', zh: '圓形圖 C', en: 'Pie Chart C', svgOpt: 'p6_q26C' },
        { key: 'D', zh: '圓形圖 D', en: 'Pie Chart D', svgOpt: 'p6_q26D' }
      ],
      correctKey: 'B', answerDisplay: 'B（圓形圖 B）',
      hint: '總數是 24，所以第 3 天佔 8/24 = 1/3 (120°)，第 1 天佔 9/24 = 3/8 (135°)，而第 1+2 天剛好 9+3=12（佔一半 180°）！',
      explanation: '第1天+第2天 = 12/24 = 一半 (180°)，第3天 = 8/24 = 1/3 (120°)，第4天 = 4/24 = 1/6 (60°)。對應圓形圖 B。'
    }),
    mcQ({
      id: 27, world: 5, topic: '折線圖與平均數比較',
      zh: '上圖折線圖顯示過去 6 週的借書量（第1至6週分別是 14、9、11、10、10、12 本）。哪幾週的借書量低於這 6 週的平均數？',
      en: 'The broken-line graph shows books borrowed over 6 weeks (W1–W6: 14, 9, 11, 10, 10, 12). Which weeks are below the 6-week average?',
      svgId: 'p6_q27',
      options: [
        { key: 'A', zh: '第一和第六週', en: 'Weeks 1 and 6' },
        { key: 'B', zh: '第二和第四週', en: 'Weeks 2 and 4' },
        { key: 'C', zh: '第二、四和五週', en: 'Weeks 2, 4 and 5' },
        { key: 'D', zh: '第二、三、四和五週', en: 'Weeks 2, 3, 4 and 5' }
      ],
      correctKey: 'C', answerDisplay: 'C（第二、四和五週）',
      hint: '先算出 6 週的平均數：(14 + 9 + 11 + 10 + 10 + 12) ÷ 6 = 11 本！再找小於 11 的週數！',
      explanation: '6 週平均數 = 66 ÷ 6 = 11 本。低於 11 本的有第 2 週 (9)、第 4 週 (10) 和第 5 週 (10)，選 C。'
    }),
    mcQ({
      id: 28, world: 5, topic: '統計圖表選擇',
      zh: '如果想清楚比較「兩條網上影片一星期內每日瀏覽量的變化與差距」，最適合使用以下哪種統計圖？\nI. 象形圖　II. 折線圖　III. 圓形圖　IV. 複合棒形圖',
      en: 'Which statistical chart(s) are most suitable for comparing the daily views of TWO online videos over a week?\nI. Pictogram   II. Broken-line graph   III. Pie chart   IV. Compound bar chart',
      options: [
        { key: 'A', zh: '只有 II', en: 'II only' },
        { key: 'B', zh: '只有 I 和 III', en: 'I and III only' },
        { key: 'C', zh: '只有 II 和 IV', en: 'II and IV only' },
        { key: 'D', zh: 'I、II、III 和 IV', en: 'I, II, III and IV' }
      ],
      correctKey: 'C', answerDisplay: 'C（只有 II 和 IV）',
      hint: '要同時比較兩組隨時間（星期一至日）變化的數據，複合折線圖和複合棒形圖最清晰！',
      explanation: '折線圖 (II) 可展示趨勢變化，複合棒形圖 (IV) 可並列比較兩條影片每天數值；象形圖和圓形圖不適合呈現兩組多日趨勢比較。選 C。'
    }),
    algQ({
      id: 29, world: 5, topic: '代數與百分數應用',
      zh: '一盒果汁糖有 50 粒，其中 R% 是檸檬味，30% 是杧果味，餘下的是蘋果味。這盒糖果有蘋果味多少粒？（用代數式表示）',
      en: 'A box has 50 candies: R% are lemon, 30% are mango, and the rest are apple. How many apple candies are there? (in terms of R)',
      placeholder: '例：50(70%-R%) 或 35-0.5R', unit: '粒', answerDisplay: '50(70% − R%) 或 35 − 0.5R',
      patterns: [
        /^50\*?\(70%-r%\)$/i,
        /^\(70%-r%\)\*?50$/i,
        /^35-0\.5r$/i,
        /^35-\(0\.5\*r\)$/i,
        /^35-r\/2$/i,
        /^35-1\/2r$/i,
        /^50\*\(1-30%-r%\)$/i
      ],
      hint: '蘋果味佔 100% − 30% − R% = (70% − R%)，總數是 50 粒，所以是 50 × (70% − R%)，或展開為 35 − 0.5R！',
      explanation: '蘋果味佔全部的 (1 − 30% − R%) = (70% − R%)，粒數為 50 × (70% − R%)（化簡亦可寫成 35 − 0.5R 或 35 − R/2）。'
    }),
    mcQ({
      id: 30, world: 5, topic: '分數列方程',
      zh: '桌面上原本有 k 粒彈珠，哥哥取去其中的 1/5 後，還餘下 16 粒。以下哪一道方程可以找出 k 的值？',
      en: 'There are k marbles on a table. After brother takes 1/5 of them, 16 marbles remain. Which equation can find k?',
      options: [
        { key: 'A', zh: '(1/5)k = 16', en: '(1/5)k = 16' },
        { key: 'B', zh: '(4/5)k = 16', en: '(4/5)k = 16' },
        { key: 'C', zh: 'k − 1/5 = 16', en: 'k − 1/5 = 16' },
        { key: 'D', zh: '16 − k = 1/5', en: '16 − k = 1/5' }
      ],
      correctKey: 'B', answerDisplay: 'B（4/5 k = 16）',
      hint: '取去了 k 的 1/5，那麼還剩下原本的 1 − 1/5 = 4/5，這 4/5 等於 16 粒！',
      explanation: '取去 1/5 後剩下全部的 4/5，所以 (4/5)k = 16 (B)。'
    })
  ];

  const WORLDS_BASE = [
    { id: 1, nameZh: '森林小徑', nameEn: 'Number Forest', range: [1, 6], theme: '#22c55e', bgTop: '#bae6fd', bgBot: '#dcfce7', ground: '#15803d', plat: '#854d0e' },
    { id: 2, nameZh: '甜點工坊', nameEn: 'Fraction Bakery', range: [7, 12], theme: '#f59e0b', bgTop: '#fef3c7', bgBot: '#ffedd5', ground: '#b45309', plat: '#d97706' },
    { id: 3, nameZh: '幾何城堡', nameEn: 'Geometry Castle', range: [13, 18], theme: '#6366f1', bgTop: '#e0e7ff', bgBot: '#f3e8ff', ground: '#4338ca', plat: '#4f46e5' },
    { id: 4, nameZh: '積木工廠', nameEn: '3D & Area Factory', range: [19, 24], theme: '#ec4899', bgTop: '#fce7f3', bgBot: '#fae8ff', ground: '#9d174d', plat: '#be185d' },
    { id: 5, nameZh: '星空數據塔', nameEn: 'Sky Data Tower', range: [25, 30], theme: '#0ea5e9', bgTop: '#0f172a', bgBot: '#1e293b', ground: '#0369a1', plat: '#0284c7', dark: true }
  ];

  const PAPERS = {
    1: {
      id: 1, titleZh: '模擬試卷 1', titleEn: 'Mock Paper 1',
      gameType: 'platformer', gameZh: '冒險跳躍大挑戰', gameEn: 'Platformer Quest', gameIcon: '🏃',
      controlsZh: 'A/D 或 ◀/▶ 移動，W/空白鍵 跳躍，靠近寶箱按 E 或 跳上觸發',
      controlsEn: 'A/D or Arrows to move, W/Space to jump, reach Chests to unlock Q1–Q30',
      worlds: WORLDS_BASE, questions: QUESTIONS
    },
    2: {
      id: 2, titleZh: '模擬試卷 2', titleEn: 'Mock Paper 2',
      gameType: 'space', gameZh: '太空戰機射擊戰', gameEn: 'Space Math Blaster', gameIcon: '🚀',
      controlsZh: 'W/A/S/D 或 方向鍵 飛行，空白鍵 發射雷射擊毀隕石，撞入能量核心作答！',
      controlsEn: 'WASD / Arrows to fly, Space to shoot meteors, fly into Energy Core to answer!',
      worlds: [
        { id: 1, nameZh: '近地軌道', nameEn: 'Low Orbit', range: [1, 6], theme: '#38bdf8', bgTop: '#020617', bgBot: '#0f172a', dark: true },
        { id: 2, nameZh: '小行星帶', nameEn: 'Asteroid Belt', range: [7, 12], theme: '#f59e0b', bgTop: '#1e1b4b', bgBot: '#312e81', dark: true },
        { id: 3, nameZh: '霓虹星雲', nameEn: 'Neon Nebula', range: [13, 18], theme: '#c084fc', bgTop: '#2e1065', bgBot: '#4c1d95', dark: true },
        { id: 4, nameZh: '赤色紅巨星', nameEn: 'Red Giant Sector', range: [19, 24], theme: '#fb7185', bgTop: '#450a0a', bgBot: '#7f1d1d', dark: true },
        { id: 5, nameZh: '銀河核心', nameEn: 'Galactic Core', range: [25, 30], theme: '#2dd4bf', bgTop: '#042f2e', bgBot: '#0f172a', dark: true }
      ],
      questions: QUESTIONS_P2
    },
    3: {
      id: 3, titleZh: '模擬試卷 3', titleEn: 'Mock Paper 3',
      gameType: 'racer', gameZh: '極速賽車衝線', gameEn: 'Turbo Math Racer', gameIcon: '🏎️',
      controlsZh: 'A/D 或 ◀/▶ 切換跑道閃避路障，空白鍵/▲ 加速，衝進檢查站閘門作答！',
      controlsEn: 'A/D or Left/Right to switch lanes, Space/Up to boost, hit Checkpoints to answer!',
      worlds: [
        { id: 1, nameZh: '陽光海岸賽道', nameEn: 'Sunny Coast Track', range: [1, 6], theme: '#ef4444', bgTop: '#38bdf8', bgBot: '#bae6fd' },
        { id: 2, nameZh: '沙漠峽谷灣', nameEn: 'Desert Canyon', range: [7, 12], theme: '#f97316', bgTop: '#fed7aa', bgBot: '#ffedd5' },
        { id: 3, nameZh: '翠綠山道', nameEn: 'Emerald Touge', range: [13, 18], theme: '#10b981', bgTop: '#a7f3d0', bgBot: '#d1fae5' },
        { id: 4, nameZh: '霓虹都會夜路', nameEn: 'Neon City Night', range: [19, 24], theme: '#8b5cf6', bgTop: '#1e1b4b', bgBot: '#312e81', dark: true },
        { id: 5, nameZh: 'F1 冠軍賽場', nameEn: 'Grand Prix Finale', range: [25, 30], theme: '#eab308', bgTop: '#0f172a', bgBot: '#1e293b', dark: true }
      ],
      questions: QUESTIONS_P3
    },
    4: {
      id: 4, titleZh: '模擬試卷 4', titleEn: 'Mock Paper 4',
      gameType: 'maze', gameZh: '勇者迷宮尋寶', gameEn: 'Dungeon Maze Explorer', gameIcon: '🏰',
      controlsZh: 'W/A/S/D 或 方向鍵 上下左右走迷宮，閃避巡邏幽靈並收集金鑰匙開啟寶箱！',
      controlsEn: 'WASD / Arrows to navigate the maze, dodge ghosts, collect keys & open Chest!',
      worlds: [
        { id: 1, nameZh: '石砌地牢', nameEn: 'Stone Dungeon', range: [1, 6], theme: '#94a3b8', bgTop: '#1e293b', bgBot: '#334155', dark: true },
        { id: 2, nameZh: '熔岩秘室', nameEn: 'Lava Crypt', range: [7, 12], theme: '#f97316', bgTop: '#431407', bgBot: '#7c2d12', dark: true },
        { id: 3, nameZh: '冰晶迷殿', nameEn: 'Frost Labyrinth', range: [13, 18], theme: '#38bdf8', bgTop: '#0c4a6e', bgBot: '#075985', dark: true },
        { id: 4, nameZh: '翡翠密林殿', nameEn: 'Emerald Ruins', range: [19, 24], theme: '#22c55e', bgTop: '#064e3b', bgBot: '#065f46', dark: true },
        { id: 5, nameZh: '黃金龍穴', nameEn: 'Dragon Vault', range: [25, 30], theme: '#eab308', bgTop: '#422006', bgBot: '#713f12', dark: true }
      ],
      questions: QUESTIONS_P4
    },
    5: {
      id: 5, titleZh: '模擬試卷 5', titleEn: 'Mock Paper 5',
      gameType: 'diver', gameZh: '深海潛艇尋寶', gameEn: 'Ocean Submarine Diver', gameIcon: '🐠',
      controlsZh: 'W/A/S/D 或 方向鍵 操控潛水艇上下左右游動，收集珍珠並避開水母打開海底寶箱！',
      controlsEn: 'WASD / Arrows to steer submarine in 4 directions, dodge jellyfish & open Chest!',
      worlds: [
        { id: 1, nameZh: '珊瑚淺海', nameEn: 'Coral Reef', range: [1, 6], theme: '#06b6d4', bgTop: '#38bdf8', bgBot: '#0284c7' },
        { id: 2, nameZh: '海藻森林', nameEn: 'Kelp Forest', range: [7, 12], theme: '#14b8a6', bgTop: '#0ea5e9', bgBot: '#0f766e' },
        { id: 3, nameZh: '沉船海灣', nameEn: 'Sunken Shipwreck', range: [13, 18], theme: '#6366f1', bgTop: '#0369a1', bgBot: '#1e3a8a', dark: true },
        { id: 4, nameZh: '發光水母洞', nameEn: 'Bioluminescent Trench', range: [19, 24], theme: '#a855f7', bgTop: '#1e1b4b', bgBot: '#3b0764', dark: true },
        { id: 5, nameZh: '海底亞特蘭蒂斯', nameEn: 'Abyssal Atlantis', range: [25, 30], theme: '#f59e0b', bgTop: '#0f172a', bgBot: '#020617', dark: true }
      ],
      questions: QUESTIONS_P5
    },
    6: {
      id: 6, titleZh: '模擬試卷 6', titleEn: 'Mock Paper 6',
      gameType: 'tower', gameZh: '雲端攀天塔', gameEn: 'Sky Tower Climber', gameIcon: '🗼',
      controlsZh: 'A/D 或 ◀/▶ 移動，W/空白鍵 二段跳與踏彈簧不斷向上攀登至塔頂挑戰門！',
      controlsEn: 'A/D or Left/Right to move, W/Space to double-jump up bounce pads to Top Gate!',
      worlds: [
        { id: 1, nameZh: '雲霧初階塔', nameEn: 'Cloudy Base Tower', range: [1, 6], theme: '#3b82f6', bgTop: '#93c5fd', bgBot: '#dbeafe' },
        { id: 2, nameZh: '彩虹風車塔', nameEn: 'Rainbow Windmill', range: [7, 12], theme: '#ec4899', bgTop: '#fbcfe8', bgBot: '#fef3c7' },
        { id: 3, nameZh: '黃金鐘樓', nameEn: 'Golden Bell Tower', range: [13, 18], theme: '#f59e0b', bgTop: '#fde68a', bgBot: '#ffedd5' },
        { id: 4, nameZh: '暮光尖塔', nameEn: 'Twilight Spire', range: [19, 24], theme: '#8b5cf6', bgTop: '#312e81', bgBot: '#581c87', dark: true },
        { id: 5, nameZh: '星辰天頂', nameEn: 'Starlight Zenith', range: [25, 30], theme: '#0ea5e9', bgTop: '#020617', bgBot: '#0f172a', dark: true }
      ],
      questions: QUESTIONS_P6
    }
  };

  function getPaper(paperId) {
    const p = Number(paperId) || 1;
    return PAPERS[p] || PAPERS[1];
  }

  function getQuestion(id, paperId) {
    const paper = getPaper(paperId || 1);
    return paper.questions.find(q => q.id === Number(id)) || null;
  }

  const WORLDS = WORLDS_BASE;

  return { PAPERS, QUESTIONS, WORLDS, getPaper, getQuestion, normalizeText };
}));
