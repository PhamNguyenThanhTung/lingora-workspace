/**
 * Công thức ghép chữ Hán: chữ kết quả = các thành phần (chữ đã có trong bộ luyện viết hoặc bộ thủ).
 * Chỉ chữ có trong bộ luyện viết mới làm "điều kiện mở khóa"; bộ thủ (亻 纟 艹 …) chỉ để hiển thị.
 */
export interface HanziRecipe {
  result: string;
  parts: string[];
  /** Mẹo nhớ bằng tiếng Việt. */
  hint: string;
}

export const HANZI_RECIPES: HanziRecipe[] = [
  { result: '好', parts: ['女', '子'], hint: 'Người con gái (女) bên đứa con (子): tốt đẹp.' },
  { result: '明', parts: ['日', '月'], hint: 'Mặt trời (日) và mặt trăng (月) cùng sáng: sáng, minh.' },
  { result: '朋', parts: ['月', '月'], hint: 'Hai mặt trăng kề nhau: bạn bè.' },
  { result: '早', parts: ['日', '十'], hint: 'Mặt trời (日) vừa nhô lên trên chữ thập (十): buổi sớm.' },
  { result: '杯', parts: ['木', '不'], hint: 'Cái ly làm bằng gỗ (木).' },
  { result: '妈', parts: ['女', '马'], hint: 'Phụ nữ (女) + 马 đọc "ma": mẹ.' },
  { result: '姐', parts: ['女', '且'], hint: 'Phụ nữ (女) + 且: chị gái.' },
  { result: '校', parts: ['木', '交'], hint: 'Cây (木) giao (交) nhau thành lớp học: trường.' },
  { result: '三', parts: ['一', '二'], hint: 'Một vạch cộng hai vạch thành ba vạch.' },
  { result: '大', parts: ['一', '人'], hint: 'Người dang rộng hai tay: to lớn.' },
  { result: '天', parts: ['一', '大'], hint: 'Một vạch phía trên người lớn: bầu trời.' },
  { result: '从', parts: ['人', '人'], hint: 'Hai người đi nối nhau: từ, theo.' },
  { result: '出', parts: ['山', '山'], hint: 'Núi chồng lên núi, bước ra ngoài.' },
  { result: '因', parts: ['囗', '大'], hint: 'Người lớn nằm trong khung: nguyên nhân.' },
  { result: '卖', parts: ['十', '买'], hint: 'Mua (买) thêm mười thành bán (卖).' },
  { result: '哥', parts: ['可', '可'], hint: 'Hai chữ "khả" ghép lại: anh trai.' },
  { result: '哪', parts: ['口', '那'], hint: 'Mở miệng (口) hỏi "kia (那) là đâu?": nào?' },
  { result: '看', parts: ['手', '目'], hint: 'Tay che trên mắt để nhìn: xem.' },
  { result: '秋', parts: ['禾', '火'], hint: 'Lúa (禾) vàng như lửa (火): mùa thu.' },
  { result: '灯', parts: ['火', '丁'], hint: 'Lửa (火) cháy trong đèn: đèn.' },
  { result: '现', parts: ['王', '见'], hint: 'Ngọc (王) hiện ra trước mắt (见): hiện ra.' },
  { result: '红', parts: ['纟', '工'], hint: 'Bộ sợi tơ (纟) + công (工): màu đỏ.' },
  { result: '练', parts: ['纟', '东'], hint: 'Bộ sợi tơ (纟) + đông (东): luyện tập.' },
  { result: '药', parts: ['艹', '约'], hint: 'Cỏ cây (艹) + ước (约): thuốc.' },
  { result: '便', parts: ['亻', '更'], hint: 'Người (亻) càng (更) thấy tiện: tiện lợi.' },
  { result: '少', parts: ['小', '丿'], hint: 'Chữ nhỏ (小) bớt đi một nét: ít.' },
];
