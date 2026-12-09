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
      .replace(/\s*(cm\^?2|cm2|cm²|cm\^?3|cm3|cm³|kg|km|m|g|l|元|蚊|dollars?|本|段|棵|條|部|個|hrs?|hours?)$/i, '')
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
      adapted: true,
      zh: 'P 和 Q 是正整數。如果 P = 8Q，「Q 是 8 的因數」這句話不一定正確。請寫出任何一個能證明它不正確的 Q 值（正整數）。',
      en: 'P and Q are positive whole numbers with P = 8Q. The statement "Q is a factor of 8" is not always true. Enter any positive whole number Q that disproves it.',
      inputType: 'text',
      placeholder: '例如輸入一個正整數',
      unit: '',
      answerDisplay: '任何不是 8 的因數的正整數（如 3、5、6、7…）',
      hint: '8 的因數只有 1、2、4、8。試隨便找一個不是 1、2、4、8 的正整數代入 Q！',
      explanation: '當 Q = 3 時，P = 8 × 3 = 24，符合 P = 8Q，但 3 不是 8 的因數。所以「Q 是 8 的因數」不一定正確（任何非 1, 2, 4, 8 的正整數皆可）。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        if (!p || p.type !== 'decimal' || !Number.isInteger(p.value) || p.value <= 0) {
          return { correct: false, feedback: '請輸入一個大於 0 的整數喔！' };
        }
        if (8 % p.value === 0) {
          return { correct: false, feedback: `當 Q = ${p.value} 時，${p.value} 剛好是 8 的因數，試找另一個不是 8 的因數的正整數！` };
        }
        return { correct: true };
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
      adapted: true,
      zh: '觀察以下四個圖形，找出陰影部分佔全圖分數值最小的圖形，並寫出該分數（以最簡分數作答）。',
      en: 'Observe the four figures below. Find the figure with the smallest fraction of shaded parts, and write that fraction in simplest form.',
      svgId: 'q5',
      inputType: 'fraction',
      placeholder: '例：4/9',
      unit: '',
      answerDisplay: '4/9',
      hint: '分別數出每個圖形的「陰影格數 / 總等份數」並化簡，然後比較大小！',
      explanation: '前三個圖形的陰影部分分別是 4/8 = 1/2、4/8 = 1/2 和 8/16 = 1/2；第四個 3×3 正方形網格有 4 格陰影，佔 4/9，小於 1/2，因此最小分數是 4/9。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        if (!p) return { correct: false };
        if (Math.abs(p.value - 4 / 9) < 1e-6) {
          if (p.type === 'fraction' && gcd(p.num, p.den) > 1) {
            return { correct: false, feedback: '分數值啱喇，不過記得要寫成最簡分數喔！' };
          }
          if (p.type === 'fraction') return { correct: true };
          return { correct: false, feedback: '請用分數形式（例如 a/b）作答！' };
        }
        return { correct: false };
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
      adapted: true,
      zh: '上圖是一個由 P、Q、R 和 S 組成的正八邊形。請判斷圖形 S 是哪一種多邊形？（填寫形狀名稱，如：三角形、四邊形…）',
      en: 'The figure shows a regular octagon formed by shapes P, Q, R and S. What polygon is shape S? (e.g. triangle, quadrilateral...)',
      svgId: 'q15',
      inputType: 'text',
      placeholder: '輸入圖形名稱（如：五邊形）',
      unit: '',
      answerDisplay: '五邊形',
      hint: '沿著圖形 S 的外圍數一數它總共有多少條邊！',
      explanation: '圖形 S 共有 5 條邊（3 條正八邊形的邊加上 2 條內部對角線），因此它是一個五邊形 (pentagon)。',
      validate(raw) {
        const s = normalizeText(raw).toLowerCase().replace(/\s+/g, '');
        const valid = ['五邊形', '五边形', '五邊', '5邊形', '5邊', '5', 'pentagon'];
        return { correct: valid.includes(s) };
      }
    },
    {
      id: 16,
      world: 3,
      topic: '立體圖形摺紙圖樣',
      adapted: true,
      zh: '上圖的摺紙圖樣可摺成哪一種立體圖形？（填寫立體圖形名稱）',
      en: 'What type of 3-D shape can be formed by folding the above net?',
      svgId: 'q16',
      inputType: 'text',
      placeholder: '輸入立體圖形名稱',
      unit: '',
      answerDisplay: '長方體（或四角柱）',
      hint: '數一數中間排成一列的長方形側面共有多少個！',
      explanation: '摺紙圖樣中間有 4 個長方形側面，上下各有摺合的底面翼片，可摺成一個長方體 / 四角柱 (cuboid)。',
      validate(raw) {
        const s = normalizeText(raw).toLowerCase().replace(/\s+/g, '');
        const valid = ['長方體', '长方体', '四角柱', '四角柱體', '正方柱', 'cuboid', 'rectangularprism', 'squareprism'];
        return { correct: valid.includes(s) };
      }
    },
    {
      id: 17,
      world: 3,
      topic: '方向與位置',
      adapted: true,
      zh: '如果公園在小屋的西北方，那麼圖中方向坐標的「北 (N)」箭嘴應該指向哪個方向？（填：上、下、左 或 右）',
      en: 'If the park is to the northwest of the house, which direction on the screen should the North (N) arrow point to? (up, down, left, or right)',
      svgId: 'q17',
      inputType: 'text',
      placeholder: '填：上、下、左 或 右',
      unit: '',
      answerDisplay: '下',
      hint: '從小屋走到公園是往紙面的「右下方」走。如果「右下方」代表「西北方」，把日常的指南針旋轉 180°，北 (N) 就會指向哪裡？',
      explanation: '公園在小屋的右下方；若右下方是西北方，代表方向轉了 180°：下方是北 (N)、右方是西 (W)、上方是南 (S)、左方是東 (E)。所以「北 (N)」指向「下」。',
      validate(raw) {
        const s = normalizeText(raw).toLowerCase().replace(/\s+/g, '');
        const valid = ['下', '下方', '向下', '下面', 'down', 'bottom', 'downward', 'downwards'];
        return { correct: valid.includes(s) };
      }
    },
    {
      id: 18,
      world: 3,
      topic: '圓的認識',
      adapted: true,
      zh: '填寫正確的數學名詞：一個圓的周界就是它的 ______。（請填寫兩個字的中文名詞，或英文名詞）',
      en: 'Fill in the math term: The perimeter of a circle is called its ______.',
      inputType: 'text',
      placeholder: '輸入數學名詞',
      unit: '',
      answerDisplay: '圓周',
      hint: '想一想圓形的周界在數學上有什麼專用名稱？（圓＿）',
      explanation: '一個圓的周界稱為它的「圓周」(circumference)。另外直徑是半徑的 2 倍，亦是圓內最長的線段。',
      validate(raw) {
        const s = normalizeText(raw).toLowerCase().replace(/\s+/g, '');
        const valid = ['圓周', '圆周', '圓週', '圓周長', 'circumference'];
        return { correct: valid.includes(s) };
      }
    },
    {
      id: 19,
      world: 4,
      topic: '立體圖形截面',
      adapted: true,
      zh: '小琪將一個立體圖形平放，然後進行橫切，如果她得出一個圓形的截面，請寫出其中一種符合條件的立體圖形名稱。',
      en: 'Kay placed a 3-D shape on a horizontal surface and cut through it horizontally, getting a circular cross section. Name one 3-D shape it could be.',
      inputType: 'text',
      placeholder: '輸入立體圖形名稱',
      unit: '',
      answerDisplay: '圓錐（或圓柱、球體）',
      hint: '想一想哪些立體圖形平放後橫切，切面會是圓形？（角柱/角錐切出來會是多邊形喔！）',
      explanation: '把圓錐、圓柱或球體平放並進行橫切，都可以得出圓形的截面！',
      validate(raw) {
        const s = normalizeText(raw).toLowerCase().replace(/\s+/g, '');
        const valid = ['圓錐', '圓錐體', '圆锥', '圆锥体', 'cone', '圓柱', '圓柱體', '圆柱', '圆柱体', 'cylinder', '球', '球體', '球体', 'sphere'];
        return { correct: valid.includes(s) };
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
      answerDisplay: '40 cm²',
      hint: '左邊整個長方形是 4 × 8 cm²；右邊兩個長方形合成一個 8 × 8 cm² 的正方形，陰影三角形佔正方形的多少？',
      explanation: '左方長方形面積 = 4 × 8 = 32 cm²。右方兩個長方形組成 8 × 8 = 64 cm² 的正方形，被分割成 8 個相等小三角形，陰影佔 1 個 = 64 ÷ 8 = 8 cm²（或 ½ × 4 × 4 = 8 cm²）。總面積 = 32 + 8 = 40 cm²。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        return { correct: Boolean(p && Math.abs(p.value - 40) < 1e-9) };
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
      adapted: true,
      zh: '根據以上的統計圖，黃太上月於「惠眾」和「千佳」兩間超級市場花費的總金額是多少元？',
      en: 'According to the above graph, what was the total amount of money spent by Mrs Wong at WaiChong and ChinKai last month (in dollars)?',
      svgId: 'q28',
      inputType: 'text',
      placeholder: '輸入總金額（元）',
      unit: '元 ($)',
      answerDisplay: '$1100',
      hint: '注意縱軸單位是「百元」！找出黃太在惠眾和千佳分別花費多少百元，相加再乘 100。',
      explanation: '黃太在惠眾花費 7.5 百元（$750），在千佳花費 3.5 百元（$350），總額 = $750 + $350 = $1100。',
      validate(raw) {
        const p = parseNumericOrFraction(raw);
        if (p && Math.abs(p.value - 11) < 1e-6) {
          return { correct: false, feedback: '留意縱軸單位是「百元」，11 百元即是多少元呢？' };
        }
        return { correct: Boolean(p && Math.abs(p.value - 1100) < 1e-9) };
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

  const WORLDS = [
    { id: 1, nameZh: '森林小徑', nameEn: 'Number Forest', range: [1, 6], theme: '#22c55e', bgTop: '#bae6fd', bgBot: '#dcfce7', ground: '#15803d', plat: '#854d0e' },
    { id: 2, nameZh: '甜點工坊', nameEn: 'Fraction Bakery', range: [7, 12], theme: '#f59e0b', bgTop: '#fef3c7', bgBot: '#ffedd5', ground: '#b45309', plat: '#d97706' },
    { id: 3, nameZh: '幾何城堡', nameEn: 'Geometry Castle', range: [13, 18], theme: '#6366f1', bgTop: '#e0e7ff', bgBot: '#f3e8ff', ground: '#4338ca', plat: '#4f46e5' },
    { id: 4, nameZh: '積木工廠', nameEn: '3D & Area Factory', range: [19, 24], theme: '#ec4899', bgTop: '#fce7f3', bgBot: '#fae8ff', ground: '#9d174d', plat: '#be185d' },
    { id: 5, nameZh: '星空數據塔', nameEn: 'Sky Data Tower', range: [25, 30], theme: '#0ea5e9', bgTop: '#0f172a', bgBot: '#1e293b', ground: '#0369a1', plat: '#0284c7', dark: true }
  ];

  function getQuestion(id) {
    return QUESTIONS.find(q => q.id === Number(id)) || null;
  }

  return { QUESTIONS, WORLDS, getQuestion, normalizeText };
}));
