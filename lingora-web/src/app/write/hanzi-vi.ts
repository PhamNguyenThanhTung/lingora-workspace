/**
 * Âm Hán Việt + nghĩa tiếng Việt + chủ đề cho các chữ Hán giản thể trong bộ luyện viết.
 * Định dạng mỗi dòng: chữ|âm Hán Việt|nghĩa|mã chủ đề.  (Dấu "—" = không có âm Hán Việt thông dụng.)
 */
export const HANZI_TOPICS: Record<string, { label: string; emoji: string }> = {
  N: { label: 'Số & đếm', emoji: '🔢' },
  P: { label: 'Con người', emoji: '🧑' },
  W: { label: 'Thiên nhiên', emoji: '🌿' },
  F: { label: 'Ăn uống', emoji: '🍜' },
  L: { label: 'Nơi chốn & đi lại', emoji: '🚇' },
  T: { label: 'Thời gian', emoji: '⏰' },
  A: { label: 'Hành động', emoji: '🏃' },
  J: { label: 'Tính chất', emoji: '✨' },
  H: { label: 'Sức khỏe', emoji: '💊' },
  G: { label: 'Từ thường gặp', emoji: '💬' },
};

const RAW = `你|nhĩ|bạn|P
好|hảo|tốt, hay|J
您|—|ngài, ông/bà (kính ngữ)|P
谢|tạ|cảm ơn|A
不|bất|không|G
客|khách|khách|P
气|khí|khí; lịch sự|G
对|đối|đúng; đối với|G
起|khởi|dậy, bắt đầu|A
没|một|không có|G
关|quan|liên quan|G
系|hệ|hệ, mối quan hệ|G
再|tái|lại, nữa|G
见|kiến|thấy, gặp|A
请|thỉnh|xin, mời|A
叫|khiếu|gọi, tên là|A
名|danh|tên|P
字|tự|chữ|G
我|ngã|tôi|P
他|tha|anh ấy|P
是|thị|là|G
学|học|học|A
生|sinh|sinh; học sinh|P
老|lão|già, cũ|P
师|sư|thầy|P
医|y|y, bác sĩ|H
人|nhân|người|P
中|trung|giữa; Trung|L
国|quốc|nước|L
一|nhất|một|N
二|nhị|hai|N
三|tam|ba|N
四|tứ|bốn|N
五|ngũ|năm|N
十|thập|mười|N
百|bách|trăm|N
岁|tuế|tuổi|N
几|kỷ|mấy|N
电|điện|điện|G
话|thoại|lời, nói|A
号|hiệu|số|N
码|mã|mã, số|N
这|giá|này|G
那|na|kia|G
什|thập|gì (什么)|G
么|ma|(trợ từ nghi vấn)|G
谁|thùy|ai|P
的|đích|của|G
书|thư|sách|G
杯|bôi|ly, cốc|F
子|tử|con; hậu tố|G
手|thủ|tay|P
机|cơ|máy|G
桌|trác|bàn|G
东|đông|phía đông|L
西|tây|phía tây|L
家|gia|nhà|L
爸|ba|bố|P
妈|ma|mẹ|P
哥|ca|anh trai|P
姐|tỉ|chị gái|P
弟|đệ|em trai|P
妹|muội|em gái|P
有|hữu|có|G
口|khẩu|miệng; nhân khẩu|P
很|ngận|rất|J
大|đại|to|J
小|tiểu|nhỏ|J
高|cao|cao|J
吃|ngật|ăn|F
看|khán|xem, nhìn|A
贵|quý|đắt; quý|J
便|tiện|tiện; rẻ|J
宜|nghi|thích hợp (便宜: rẻ)|J
新|tân|mới|J
忙|mang|bận|J
现|hiện|hiện (nay)|T
在|tại|ở; đang|G
点|điểm|giờ; điểm|T
分|phân|phút; chia|T
床|sàng|giường|L
睡|thụy|ngủ|A
觉|giác|ngủ; cảm giác|A
上|thượng|trên, lên|L
班|ban|ca; lớp|A
饭|phạn|cơm|F
每|mỗi|mỗi|T
天|thiên|ngày; trời|T
早|tảo|sớm|T
晚|vãn|tối; muộn|T
喝|hát|uống|F
米|mễ|gạo|F
面|diện|mì; mặt|F
条|điều|sợi; điều|G
水|thủy|nước|W
茶|trà|trà|F
咖|ca|(cà phê)|F
啡|phê|(cà phê)|F
想|tưởng|nghĩ; muốn|A
喜|hỉ|thích; vui|A
欢|hoan|vui|A
菜|thái|rau; món ăn|F
哪|ná|nào|G
儿|nhi|con; hậu tố|G
校|hiệu|trường|L
商|thương|thương mại|L
店|điếm|cửa hàng|L
院|viện|viện|L
下|hạ|dưới, xuống|L
里|lý|trong; dặm|L
前|tiền|trước|L
旁|bàng|bên cạnh|L
边|biên|bên; biên|L
多|đa|nhiều|J
少|thiểu|ít|J
钱|tiền|tiền|G
块|khối|đồng; cục|N
买|mãi|mua|A
卖|mại|bán|A
苹|bình|(quả táo)|F
果|quả|quả|F
衣|y|áo|G
服|phục|quần áo; phục|G
太|thái|quá|J
个|cá|cái (lượng từ)|G
去|khứ|đi|A
来|lai|đến|A
坐|tọa|ngồi|A
地|địa|đất|L
铁|thiết|sắt|L
出|xuất|ra|A
租|tô|thuê|A
车|xa|xe|L
飞|phi|bay|A
怎|chẩm|thế nào|G
走|tẩu|đi bộ|A
左|tả|trái|L
右|hữu|phải|L
周|chu|tuần|T
末|mạt|cuối|T
昨|tạc|hôm qua|T
明|minh|sáng; ngày mai|T
影|ảnh|bóng; phim|G
听|thính|nghe|A
说|thuyết|nói|A
会|hội|biết; sẽ; họp|A
能|năng|có thể|A
朋|bằng|bạn|P
友|hữu|bạn|P
爬|—|leo, trèo|A
山|sơn|núi|W
做|tố|làm|A
打|đả|đánh|A
扫|tảo|quét|A
洗|tẩy|rửa|A
玩|ngoạn|chơi|A
累|lụy|mệt|J
兴|hưng|hứng thú|A
过|quá|qua; từng|A
北|bắc|phía bắc|L
京|kinh|kinh đô|L
长|trường|dài; trưởng|J
城|thành|thành|L
旅|lữ|du lịch|A
游|du|đi chơi; bơi|A
次|thứ|lần|N
从|tòng|từ|G
饺|giảo|(sủi cảo)|F
剧|kịch|kịch|G
意|ý|ý|G
思|tư|nghĩ|A
正|chính|đúng; chính|G
视|thị|nhìn|G
脑|não|não|H
音|âm|âm|G
乐|nhạc|nhạc; vui|G
写|tả|viết|A
作|tác|làm|A
业|nghiệp|nghề; bài tập|G
等|đẳng|đợi; v.v.|A
着|trước|(trợ từ đang)|G
算|toán|tính|A
准|chuẩn|chuẩn|A
备|bị|chuẩn bị|A
考|khảo|thi|A
试|thí|thử; thi|A
年|niên|năm|T
因|nhân|vì|G
为|vì|vì; là|G
所|sở|sở; nơi|G
以|dĩ|để; dùng|G
虽|tuy|tuy|G
然|nhiên|nhiên|G
但|đãn|nhưng|G
决|quyết|quyết|A
定|định|định|A
已|dĩ|đã|T
经|kinh|kinh; trải qua|G
比|tỉ|so sánh|G
样|dạng|dạng|G
更|cánh|càng, hơn|J
最|tối|nhất|J
远|viễn|xa|J
近|cận|gần|J
快|khoái|nhanh|J
慢|mạn|chậm|J
得|đắc|được|G
还|hoàn|còn; trả|G
或|hoặc|hoặc|G
者|giả|người; kẻ|G
可|khả|có thể|G
鲜|tiên|tươi|J
选|tuyển|chọn|A
病|bệnh|bệnh|H
感|cảm|cảm|H
冒|mạo|cảm mạo|H
发|phát|phát|H
烧|thiêu|sốt; đốt|H
头|đầu|đầu|H
疼|đông|đau|H
药|dược|thuốc|H
休|hưu|nghỉ|H
息|tức|nghỉ; hơi thở|H
身|thân|thân|H
体|thể|thể|H
应|ứng|nên|G
该|cai|nên|G
别|biệt|đừng; khác|G
单|đơn|đơn|G
务|vụ|vụ|G
员|viên|nhân viên|P
碗|uyển|bát|F
瓶|bình|chai|F
给|cấp|cho|A
辣|lạt|cay|F
结|kết|kết|A
账|trướng|hóa đơn|G
饱|bão|no|F
喂|úy|alo|G
找|trảo|tìm|A
告|cáo|báo|A
诉|tố|nói|A
约|ước|hẹn|A
开|khai|mở|A
回|hồi|về|A
先|tiên|trước|T
工|công|công việc|A
公|công|công|G
司|ty|ty|L
理|lý|lý|G
同|đồng|cùng|P
事|sự|việc|G
办|biện|làm; xử lý|A
室|thất|phòng|L
印|ấn|in|G
文|văn|văn|G
件|kiện|món; tài liệu|G
习|tập|tập|A
练|luyện|luyện|A
汉|hán|Hán|G
雨|vũ|mưa|W
雪|tuyết|tuyết|W
热|nhiệt|nóng|W
冷|lãnh|lạnh|W
春|xuân|xuân|W
秋|thu|thu|W
度|độ|độ|W
伞|tản|ô, dù|W
舒|thư|thoải mái|J
离|ly|xa; cách|G
到|đáo|đến|A
往|vãng|hướng tới|L
场|trường|sân; nơi|L
火|hỏa|lửa|W
站|trạm|ga; đứng|L
票|phiếu|vé|L
时|thời|thời|T
路|lộ|đường|L
红|hồng|đỏ|J
绿|lục|xanh lá|J
灯|đăng|đèn|G
女|nữ|phụ nữ, con gái|P
日|nhật|mặt trời; ngày|T
木|mộc|cây; gỗ|W
月|nguyệt|mặt trăng; tháng|T`;

export interface HanziInfo { hanViet: string; meaning: string; topic: string }

export const HANZI_INFO: Map<string, HanziInfo> = new Map(
  RAW.split('\n').map((line) => {
    const [glyph, hanViet, meaning, topic] = line.split('|');
    return [glyph, { hanViet: hanViet === '—' ? '' : hanViet, meaning, topic }] as const;
  }),
);
