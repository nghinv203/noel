/**
 * Mọi nội dung cá nhân của câu chuyện nằm ở đây.
 * Sửa chữ, tên, thư... chỉ cần sửa file này.
 */

export interface Caption {
  line: string
  en?: string
}

export interface Letter {
  greeting: string
  paragraphs: string[]
  closing: string
  signature: string
}

export const storyConfig = {
  sender: 'Nghị',
  recipient: 'Hoa',
  pronouns: { sender: 'anh', recipient: 'em' },
  theme: 'christmas-garden',
  primaryMemory: 'Ngày đầu tiên anh tỏ tình',
  language: 'vi-en',

  loading: {
    greeting: 'Đợi anh một chút nhé…',
    detail: 'Anh đang thắp đèn trong khu vườn',
  },

  gift: {
    /** Lời gọi đứng riêng một dòng phía trên, chữ lớn (tên cố định, không cho nhập). */
    address: 'Hoa,',
    title: 'Anh có một món quà nhỏ dành cho em...',
    subtitle: 'A little Christmas surprise for you.',
    action: 'Mở món quà của anh',
    tapHint: 'Hoặc chạm vào quả cầu tuyết',
  },

  captions: {
    garden: {
      line: 'Chào mừng em đến khu vườn Giáng Sinh của chúng mình.',
      en: 'Welcome to our little Christmas world.',
    },
    hearts: {
      line: 'Giữa thế giới rộng lớn này, anh thật vui vì có em xuất hiện.',
      en: 'Somehow, you became my favorite part of every day.',
    },
    confession: {
      line: 'Anh vẫn luôn trân trọng khoảnh khắc ngày đầu tiên anh lấy hết can đảm để nói lời yêu em.',
      en: 'That was the beginning of something beautiful.',
    },
    letter: {
      line: 'Anh có vài điều muốn viết cho em.',
    },
    crystal: {
      line: 'Đây là trái tim nhỏ anh muốn gửi tặng em.',
      en: 'A little piece of my heart, just for you.',
    },
  } satisfies Record<string, Caption>,

  prompts: {
    envelope: 'Chạm vào phong thư để mở',
    envelopeButton: 'Mở thư',
    heart: 'Chạm vào trái tim để đọc lời nhắn bí mật',
    heartButton: 'Đọc lời nhắn',
  },

  letter: {
    greeting: 'Hoa ơi, tối nay đi chơi về em có mệt không?',
    paragraphs: [
      'Về đến nhà rồi mà anh vẫn còn thấy vui lây từ buổi tối nay. Nghĩ cũng nhanh thật, mới có một tháng thôi mà anh thấy thời gian trôi vèo một cái, ngày nào cũng thấy nhẹ nhõm và vui hơn hẳn từ lúc có em. Trước đây Noel với anh cũng chỉ là một ngày bình thường thôi, ra đường thấy đông người, trời lại lạnh. Nhưng năm nay tự nhiên thấy khác hẳn, chỉ vì có một người để hẹn đi chơi, để đi dạo cùng và để quan tâm.',
      'Tự nhiên tối nay đi dưới trời se lạnh lại nhớ hôm đầu tiên anh lấy hết can đảm nói lời yêu em. Nghĩ lại vẫn thấy lúc đó mình hơi ngốc, tim đập thình thịch, nói năng chẳng đâu vào đâu. Trong đầu thì nghĩ bao nhiêu thứ nhưng lúc mở miệng ra lại cứ lúng túng. May mà Hoa không chê anh vụng về, còn chịu làm người yêu anh nữa.',
      'Một tháng chưa phải là dài, chúng mình vẫn còn nhiều chuyện chưa biết hết về nhau và đang tìm hiểu nhau mỗi ngày. Anh chẳng hứa gì xa xôi đâu, chỉ mong từ giờ về sau sẽ luôn kiên nhẫn, luôn ở cạnh, quan tâm và làm em cười nhiều hơn. Hy vọng những mùa Noel sau, hay cả những ngày bình thường khác nữa, chúng mình vẫn sẽ ở cạnh nhau vui vẻ như thế này.',
      'Cảm ơn em vì buổi tối nay và vì đã đến bên anh nhé. Chúc cô gái của anh một mùa Giáng sinh thật ấm áp, luôn xinh xắn và vui vẻ.',
    ],
    closing: 'Đi chơi về mệt rồi thì tẩy trang, nghỉ ngơi sớm đi, ngủ ngon nha!',
    signature: 'Nghị',
    action: 'Anh còn một món quà nữa...',
  } satisfies Letter & { action: string },

  secret: {
    title: 'Lá thư bí mật',
    paragraphs: [
      'Anh không biết tương lai sẽ có bao nhiêu điều chờ đợi chúng mình, nhưng anh mong rằng trong những mùa Giáng Sinh tiếp theo, người cùng anh đón những khoảnh khắc ấy vẫn sẽ là em.',
      'Cảm ơn em vì đã đến bên anh, Hoa.',
    ],
    signature: 'Nghị',
  },

  finale: {
    title: 'Merry Christmas, Hoa ❤️',
    line: 'Anh mong chúng mình sẽ còn cùng nhau đón thật nhiều mùa Giáng Sinh nữa.',
    en: 'With love, from Nghị.',
  },

  ui: {
    continue: 'Tiếp tục',
    replay: 'Xem lại',
    restart: 'Bắt đầu lại',
    progress: (current: number, total: number) => `Cảnh ${current} trên ${total}`,
    audioError: 'Không phát được nhạc, nhưng khu vườn vẫn đang chờ em.',
    fallbackNote: 'Thiết bị này chưa hiển thị được 3D, nên anh vẽ khu vườn bằng tranh cho em xem nhé.',
  },
} as const
