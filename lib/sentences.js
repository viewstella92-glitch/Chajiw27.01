// Daily sentences grouped by learning goal. Pinyin checked against the HSK
// dictionary readings; 一 and 不 are written with their spoken tone change.
export const GOALS = [
  { id: "daily", icon: "☕", label: "ใช้ในชีวิตประจำวัน", desc: "ทักทาย พูดคุยเรื่องทั่วไป" },
  { id: "travel", icon: "✈️", label: "เที่ยวจีน", desc: "ถามทาง ซื้อของ สั่งอาหาร" },
  { id: "work", icon: "💼", label: "ใช้ในการทำงาน", desc: "ประชุม ติดต่องาน" },
  { id: "hsk", icon: "📝", label: "เตรียมสอบ HSK", desc: "ไวยากรณ์และคำศัพท์ที่ออกสอบ" },
];

export const SENTENCES = {
  daily: [
    { hanzi: "今天也要加油。", pinyin: "Jīntiān yě yào jiāyóu.", thai: "วันนี้ก็พยายามเข้านะ", note: "也 = ด้วย / เช่นกัน" },
    { hanzi: "慢慢来，不着急。", pinyin: "Mànmàn lái, bù zháojí.", thai: "ค่อย ๆ ทำ ไม่ต้องรีบ", note: "慢慢 = ค่อย ๆ" },
    { hanzi: "今天天气很好。", pinyin: "Jīntiān tiānqì hěn hǎo.", thai: "วันนี้อากาศดีมาก", note: "很 ใช้หน้าคุณศัพท์ในประโยคบอกลักษณะ" },
    { hanzi: "你吃饭了吗？", pinyin: "Nǐ chīfàn le ma?", thai: "กินข้าวหรือยัง", note: "คำทักทายที่ใช้กันบ่อยในจีน" },
    { hanzi: "我有点儿累。", pinyin: "Wǒ yǒudiǎnr lèi.", thai: "ฉันเหนื่อยนิดหน่อย", note: "有点儿 + คุณศัพท์ = …นิดหน่อย (มักใช้กับความรู้สึกไม่ดี)" },
    { hanzi: "周末你想做什么？", pinyin: "Zhōumò nǐ xiǎng zuò shénme?", thai: "สุดสัปดาห์คุณอยากทำอะไร", note: "周末 = สุดสัปดาห์" },
    { hanzi: "我喜欢听音乐。", pinyin: "Wǒ xǐhuan tīng yīnyuè.", thai: "ฉันชอบฟังเพลง", note: "喜欢 + กริยา = ชอบ…" },
    { hanzi: "早点儿睡觉吧。", pinyin: "Zǎo diǎnr shuìjiào ba.", thai: "นอนเร็วหน่อยนะ", note: "早点儿 = เร็วขึ้นหน่อย" },
  ],
  travel: [
    { hanzi: "请问，地铁站在哪儿？", pinyin: "Qǐngwèn, dìtiězhàn zài nǎr?", thai: "ขอถามหน่อย สถานีรถไฟใต้ดินอยู่ที่ไหน", note: "请问 ใช้ขึ้นต้นเวลาถามคนแปลกหน้าอย่างสุภาพ" },
    { hanzi: "这个多少钱？", pinyin: "Zhège duōshao qián?", thai: "อันนี้ราคาเท่าไหร่", note: "多少钱 ใช้ถามราคา" },
    { hanzi: "可以便宜一点吗？", pinyin: "Kěyǐ piányi yìdiǎn ma?", thai: "ลดราคาได้หน่อยไหม", note: "คุณศัพท์ + 一点 = …ขึ้นอีกหน่อย" },
    { hanzi: "我想去机场。", pinyin: "Wǒ xiǎng qù jīchǎng.", thai: "ฉันอยากไปสนามบิน", note: "想 + กริยา = อยาก…" },
    { hanzi: "我要一杯咖啡。", pinyin: "Wǒ yào yì bēi kāfēi.", thai: "ฉันขอกาแฟหนึ่งแก้ว", note: "杯 เป็นลักษณนามของเครื่องดื่มเป็นแก้ว" },
    { hanzi: "洗手间在哪里？", pinyin: "Xǐshǒujiān zài nǎlǐ?", thai: "ห้องน้ำอยู่ที่ไหน", note: "在哪里 = อยู่ที่ไหน" },
    { hanzi: "我不吃辣的。", pinyin: "Wǒ bù chī là de.", thai: "ฉันไม่กินเผ็ด", note: "คุณศัพท์ + 的 ใช้แทนคำนาม (ของเผ็ด)" },
    { hanzi: "请帮我拍一张照片。", pinyin: "Qǐng bāng wǒ pāi yì zhāng zhàopiàn.", thai: "ช่วยถ่ายรูปให้ฉันหน่อย", note: "张 เป็นลักษณนามของสิ่งแบน ๆ เช่น รูปถ่าย" },
  ],
  work: [
    { hanzi: "我们明天开会。", pinyin: "Wǒmen míngtiān kāihuì.", thai: "พรุ่งนี้พวกเราประชุม", note: "开会 = ประชุม" },
    { hanzi: "这个问题我来处理。", pinyin: "Zhège wèntí wǒ lái chǔlǐ.", thai: "ปัญหานี้ฉันจัดการเอง", note: "我来 + กริยา = ฉันขอเป็นคนทำเอง" },
    { hanzi: "请把文件发给我。", pinyin: "Qǐng bǎ wénjiàn fā gěi wǒ.", thai: "ช่วยส่งเอกสารมาให้ฉันหน่อย", note: "把 ยกกรรมขึ้นมาไว้หน้ากริยา" },
    { hanzi: "我下午有空。", pinyin: "Wǒ xiàwǔ yǒu kòng.", thai: "ตอนบ่ายฉันว่าง", note: "有空 = ว่าง มีเวลา" },
    { hanzi: "这件事很重要。", pinyin: "Zhè jiàn shì hěn zhòngyào.", thai: "เรื่องนี้สำคัญมาก", note: "件 เป็นลักษณนามของเรื่องราว" },
    { hanzi: "我们一起努力吧。", pinyin: "Wǒmen yìqǐ nǔlì ba.", thai: "มาพยายามด้วยกันนะ", note: "吧 ท้ายประโยคใช้ชวนหรือเสนอแนะ" },
    { hanzi: "你什么时候方便？", pinyin: "Nǐ shénme shíhou fāngbiàn?", thai: "คุณสะดวกเมื่อไหร่", note: "什么时候 = เมื่อไหร่" },
    { hanzi: "谢谢你的帮助。", pinyin: "Xièxie nǐ de bāngzhù.", thai: "ขอบคุณที่ช่วยเหลือ", note: "的 แสดงความเป็นเจ้าของ" },
  ],
  hsk: [
    { hanzi: "我每天学一点中文。", pinyin: "Wǒ měitiān xué yìdiǎn Zhōngwén.", thai: "ฉันเรียนภาษาจีนวันละนิด", note: "每天 = ทุกวัน, 一点 = นิดหน่อย" },
    { hanzi: "他比我高。", pinyin: "Tā bǐ wǒ gāo.", thai: "เขาสูงกว่าฉัน", note: "A 比 B + คุณศัพท์ = A …กว่า B" },
    { hanzi: "我已经吃饭了。", pinyin: "Wǒ yǐjīng chīfàn le.", thai: "ฉันกินข้าวแล้ว", note: "已经…了 = …แล้ว" },
    { hanzi: "你会说汉语吗？", pinyin: "Nǐ huì shuō Hànyǔ ma?", thai: "คุณพูดภาษาจีนได้ไหม", note: "会 = ทำได้ (จากการเรียนรู้)" },
    { hanzi: "我在图书馆看书。", pinyin: "Wǒ zài túshūguǎn kàn shū.", thai: "ฉันอ่านหนังสืออยู่ที่ห้องสมุด", note: "在 + สถานที่ วางไว้หน้ากริยา" },
    { hanzi: "因为下雨，所以我没去。", pinyin: "Yīnwèi xià yǔ, suǒyǐ wǒ méi qù.", thai: "เพราะฝนตก ฉันจึงไม่ได้ไป", note: "因为…所以… = เพราะ…จึง…" },
    { hanzi: "这本书比那本有意思。", pinyin: "Zhè běn shū bǐ nà běn yǒu yìsi.", thai: "หนังสือเล่มนี้น่าสนใจกว่าเล่มนั้น", note: "本 เป็นลักษณนามของหนังสือ" },
    { hanzi: "我把作业做完了。", pinyin: "Wǒ bǎ zuòyè zuò wán le.", thai: "ฉันทำการบ้านเสร็จแล้ว", note: "把 + กรรม + กริยา + ผลลัพธ์" },
  ],
};

// Same sentence all day, a new one each day.
export function sentenceForDay(goal, dateStr) {
  const list = SENTENCES[goal] || SENTENCES.daily;
  const day = Math.floor(new Date(dateStr + "T00:00:00").getTime() / 86400000);
  return list[((day % list.length) + list.length) % list.length];
}
