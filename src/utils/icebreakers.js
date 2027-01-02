/* ==========================================================================
   Icebreaker Mini-Games Data (Thật hay Thách & Chọn 1 trong 2)
   No SQL changes required — encoded inside message content like Stickers/GIFs.
   ========================================================================== */

export const ICEBREAKER_GAMES = {
  truth: [
    { id: 't1', text: 'Ấn tượng đầu tiên của bạn khi nhìn hồ sơ của mình là gì?' },
    { id: 't2', text: 'Buổi hẹn đầu tiên lý tưởng ở Huế / Đà Nẵng của bạn sẽ đi đâu?' },
    { id: 't3', text: 'Bài hát bạn đang nghe đi nghe lại dạo gần đây là bài nào?' },
    { id: 't4', text: 'Món ăn nào bạn có thể ăn cả tuần không ngán?' },
    { id: 't5', text: 'Tật xấu đáng yêu nhất của bạn là gì?' },
    { id: 't6', text: 'Điều gì khiến bạn bật cười nhanh nhất?' },
    { id: 't7', text: 'Bạn là người hướng nội, hướng ngoại hay tùy người?' },
    { id: 't8', text: 'Một thói quen lạ lùng của bạn mà ít ai biết?' },
    { id: 't9', text: 'Kỷ niệm sinh viên đáng nhớ nhất của bạn tới giờ?' },
    { id: 't10', text: 'Green flag lớn nhất ở một người theo bạn là gì?' },
    { id: 't11', text: 'Môn học nào từng làm bạn "ám ảnh" nhất?' },
    { id: 't12', text: 'Nếu được rảnh cả ngày mai mà không phải lo deadline, bạn làm gì?' },
  ],
  dare: [
    { id: 'd1', text: 'Gửi 1 câu thả thính sến nhất mà bạn từng nghe (hoặc tự nghĩ)!' },
    { id: 'd2', text: 'Đánh giá mức độ hợp gu của tụi mình từ 1 đến 10 kèm 1 lý do vui.' },
    { id: 'd3', text: 'Miêu tả bản thân chỉ bằng đúng 3 emoji.' },
    { id: 'd4', text: 'Kể 1 câu chuyện "quê" nhớ đời thời đi học của bạn.' },
    { id: 'd5', text: 'Đề xuất 1 quán cà phê tủ ở Huế hoặc Đà Nẵng cho buổi gặp đầu tiên.' },
    { id: 'd6', text: 'Gửi 1 cái GIF hoặc Sticker thể hiện tâm trạng của bạn ngay lúc này.' },
    { id: 'd7', text: 'Nói 1 lời khen thật lòng cho đối phương nhé.' },
    { id: 'd8', text: 'Chia sẻ tên 1 bộ phim bạn nhất định muốn xem chung cùng ai đó.' },
    { id: 'd9', text: 'Thử đặt cho đối phương một biệt danh dễ thương.' },
    { id: 'd10', text: 'Kể 3 điều bạn đang thích nhất trong tuần này.' },
  ],
  wyr: [
    { id: 'w1', a: 'Cà phê ngắm sông Hương', b: 'Dạo biển Mỹ Khê buổi tối' },
    { id: 'w2', a: 'Bún bò Huế sáng sớm', b: 'Mì Quảng trưa nắng' },
    { id: 'w3', a: 'Hẹn hò ở quán nhỏ yên tĩnh', b: 'Đi dạo phố đông vui' },
    { id: 'w4', a: 'Thức khuya xem phim', b: 'Dậy sớm đi chạy bộ' },
    { id: 'w5', a: 'Nhắn tin suốt ngày', b: 'Gặp mặt nói chuyện trực tiếp' },
    { id: 'w6', a: 'Du lịch núi (Bà Nà / Hải Vân)', b: 'Du lịch biển (Lăng Cô / Hội An)' },
    { id: 'w7', a: 'Trà sữa full topping', b: 'Cà phê muối' },
    { id: 'w8', a: 'Người hay chọc cười', b: 'Người ấm áp lắng nghe' },
    { id: 'w9', a: 'Nuôi mèo', b: 'Nuôi chó' },
    { id: 'w10', a: 'Hẹn đi ăn lẩu nướng', b: 'Hẹn đi workshop làm gốm' },
    { id: 'w11', a: 'Nấu ăn chung ở nhà', b: 'Đi khám phá quán mới' },
    { id: 'w12', a: 'Mùa mưa se lạnh ở Huế', b: 'Mùa hè nắng gió Đà Nẵng' },
  ],
};

export function encodeGameMessage(type, id) {
  return `[GAME:${type}:${id}]`;
}

export function parseGameMessage(text) {
  const m = String(text || '').match(/^\[GAME:(truth|dare|wyr):([a-z0-9_-]+)\]$/i);
  if (!m) return null;
  const type = m[1].toLowerCase();
  const id = m[2].toLowerCase();
  const list = ICEBREAKER_GAMES[type];
  if (!list) return null;
  const item = list.find((x) => x.id === id);
  if (!item) return null;
  return { type, item };
}

export function pickRandomGame(type) {
  const list = ICEBREAKER_GAMES[type] || ICEBREAKER_GAMES.truth;
  return list[Math.floor(Math.random() * list.length)];
}
