// Ten hand-placed stages. Side stages are lists of 480 px sections, so every number below is local to one screen.
// g: solid ground [x, width, top]    p: one-way ledges [x, y, width, {fall} or {mv:[dx, dy, ticks]}]
// f: enemies [x, type, feet y]       hz: hazards    pod: [x, weapon]    heart: [x, y]
const FALL = { fall: 1 };
const STAGES = [
    {
        name: tx('RỪNG SƯƠNG ĐỎ'), sub: tx('Theo đường mòn đến tháp tín hiệu'), theme: 'forest', kind: 'side', below: 'water', boss: 'wall',
        s: [
            { f: [[420,'run'],[470,'run']], pod: [300,'M'] },
            { p: [[70,178,100],[230,178,110]], f: [[290,'rifle',178],[380,'run'],[430,'run']] },
            { g: [[0,170],[250,230]], p: [[165,196,90]], f: [[330,'rifle'],[450,'run']] },
            { g: [[0,480],[210,270,184]], p: [[90,146,90]], f: [[120,'run'],[300,'rifle',184],[420,'turret',184]], pod: [60,'S'] },
            { g: [[0,120],[200,90],[370,110]], p: [[190,174,110]], f: [[245,'rifle',174],[420,'run'],[450,'run']], heart: [245,128] },
            { p: [[40,178,110],[180,132,110],[330,178,110]], f: [[235,'sniper',132],[100,'run'],[400,'run'],[440,'rifle']] },
            { p: [[130,174,90],[260,174,90]], f: [[200,'turret'],[330,'rifle'],[420,'run'],[460,'run']], pod: [80,'M'] }
        ],
        arena: { p: [[70,178,84],[200,142,84]], wall: 392 }
    },
    {
        name: tx('CẦU GÃY'), sub: tx('Ván cầu sập khi giẫm lên. Rơi xuống nước vẫn bơi được'), theme: 'river', kind: 'side', below: 'water', boss: 'sub',
        s: [
            { g: [[0,300]], p: [[300,226,60,FALL],[360,226,60,FALL],[420,226,60,FALL]], f: [[230,'run'],[275,'rifle']], pod: [150,'S'] },
            { g: [[30,110]], p: [[0,226,30],[165,194,70],[265,162,70],[365,194,70]], f: [[95,'rifle'],[300,'rifle',162],[215,'diver'],[420,'diver']] },
            { g: [[0,60],[400,80]], p: [[60,226,56,FALL],[116,226,56,FALL],[172,226,56,FALL],[228,226,56,FALL],[284,226,56,FALL],[340,226,60,FALL]], f: [[200,'drone',90],[420,'rifle'],[450,'run']] },
            { g: [[0,480],[240,240,186]], p: [[120,180,80]], f: [[200,'run'],[330,'turret',186],[420,'sniper',186]], pod: [40,'L'] },
            { g: [[0,70],[410,70]], p: [[110,200,64],[210,170,64],[310,200,64]], f: [[242,'rifle',170],[190,'diver'],[290,'diver'],[320,'drone',80],[440,'run']], heart: [242,126] },
            { g: [[0,180]], p: [[180,226,60,FALL],[240,226,60,FALL],[300,226,60,FALL],[360,226,60,FALL],[420,226,60,FALL],[240,168,110]], f: [[130,'rifle'],[160,'run'],[290,'sniper',168],[420,'drone',90]] },
            { p: [[150,178,90],[300,178,90]], f: [[220,'run'],[260,'run'],[345,'rifle',178],[410,'rifle']], pod: [60,'M'] }
        ],
        arena: { g: [[0,110]], p: [[130,190,70],[240,158,70],[350,190,70]] }
    },
    {
        name: tx('CĂN CỨ BÍ MẬT'), sub: tx('Phá hết ổ điện trên tường để mở cửa'), theme: 'base', kind: 'base', boss: 'storm',
        rooms: [
            { cells: [[-.7,'gun'],[0,'cell'],[.7,'gun']], foes: ['side','charge'], rate: 110 },
            { cells: [[-.9,'cell'],[-.3,'gun'],[.3,'gun'],[.9,'cell']], foes: ['side','charge'], rate: 92 },
            { cells: [[-.6,'hatch'],[0,'gun'],[.6,'hatch']], foes: ['side','charge','roll'], rate: 80 }
        ]
    },
    {
        name: tx('THÁC ĐÁ'), sub: tx('Leo lên đỉnh. Đừng để rơi khỏi khung hình'), theme: 'cliff', kind: 'climb', below: 'pit', boss: 'spider',
        // Bottom section first. y runs down from the top of each 270 px section.
        s: [
            { p: [[60,184,110],[220,138,110],[60,92,110],[240,38,130]], f: [[270,'rifle',138],[110,'rifle',92]], pod: [60,'M'] },
            { p: [[60,254,110],[200,200,90],[340,146,100],[200,92,90],[50,38,110]], f: [[395,'nade',146],[245,'turret',92],[110,'drone',60]], hz: [{ k:'rocks', x:180, per:190 }] },
            { p: [[180,254,100],[60,200,80,{mv:[200,0,260]}],[330,146,100],[160,92,120],[330,38,100]], f: [[385,'rifle',146],[220,'sniper',92],[380,'leap',38]], pod: [150,'S'], hz: [{ k:'rocks', x:120, per:170 }] },
            { p: [[190,254,110],[40,200,110],[180,146,110],[330,92,110],[180,38,110]], f: [[90,'nade',200],[390,'turret',92],[230,'drone',40],[300,'drone',80]], heart: [385,56], hz: [{ k:'rocks', x:310, per:160 }] },
            { p: [[40,254,110],[190,200,110,FALL],[340,146,110],[200,92,100,FALL],[60,38,130]], f: [[400,'rifle',146],[90,'leap',254],[120,'nade',38]], pod: [60,'L'] }
        ],
        arena: { p: [[0,226,480],[40,172,90],[350,172,90]] }
    },
    {
        name: tx('TÀU ĐÊM'), sub: tx('Chạy trên nóc toa. Coi chừng khe nối'), theme: 'rail', kind: 'side', below: 'pit', boss: 'heli', floor: 206,
        s: [
            { g: [[0,430]], f: [[320,'run'],[390,'rifle']], pod: [200,'S'] },
            { g: [[0,200],[250,230],[330,54,176]], f: [[175,'run'],[357,'rifle',176],[300,'drone',70],[450,'run']] },
            { g: [[40,440],[180,60,172]], p: [[270,162,70]], f: [[210,'leap',172],[300,'shield'],[420,'run']] },
            { g: [[0,180],[240,60],[360,120]], f: [[270,'rifle'],[330,'drone',80],[420,'leap']], pod: [60,'L'], heart: [270,120] },
            { g: [[0,440],[150,54,176],[290,54,176]], f: [[177,'sniper',176],[317,'nade',176],[400,'run'],[425,'run']] },
            { g: [[0,220],[280,200]], f: [[150,'shield'],[330,'leap'],[380,'drone',70],[420,'drone',100],[450,'rifle']], pod: [120,'M'] },
            { g: [[30,450],[220,90,172]], f: [[265,'rifle',172],[350,'leap'],[400,'shield']] }
        ],
        arena: { g: [[20,440]], p: [[80,156,90],[310,156,90]] }
    },
    {
        name: tx('ĐÈO TUYẾT'), sub: tx('Mặt băng trơn, hãy hãm đà sớm'), theme: 'snow', kind: 'side', below: 'pit', boss: 'tank', ice: 1,
        s: [
            { g: [[0,480],[300,180,196]], f: [[260,'run'],[380,'rifle',196],[440,'nade',196]] },
            { g: [[0,160,196],[160,120],[280,200,190]], f: [[230,'run'],[340,'sniper',190],[440,'nade',190]], pod: [80,'R'] },
            { g: [[0,120,190],[200,110,190],[390,90,190]], p: [[125,150,60]], f: [[250,'rifle',190],[320,'drone',80],[430,'shield',190]] },
            { g: [[0,480],[120,70,190],[190,90,154],[280,70,190]], f: [[155,'mine',190],[235,'nade',154],[400,'mine'],[445,'mine']], heart: [235,108] },
            { g: [[0,200],[280,200]], p: [[180,182,120],[60,150,80],[340,150,80]], f: [[100,'sniper',150],[240,'rifle',182],[380,'sniper',150],[430,'run']], pod: [40,'S'] },
            { g: [[0,480],[220,260,186]], f: [[180,'shield'],[300,'nade',186],[400,'rifle',186],[440,'run',186]] },
            { g: [[0,180],[260,220]], p: [[176,196,90,FALL]], f: [[130,'leap'],[330,'shield'],[410,'nade'],[455,'rifle']], pod: [300,'M'] }
        ],
        arena: { p: [[60,172,90],[330,172,90]] }
    },
    {
        name: tx('NHÀ MÁY THÉP'), sub: tx('Đèn nháy báo trước lửa và máy dập'), theme: 'factory', kind: 'side', below: 'pit', boss: 'robot',
        s: [
            { hz: [{ k:'jet', x:240, h:76, on:60, off:100 }], f: [[330,'rifle'],[430,'mine']], pod: [120,'L'] },
            { g: [[0,110],[370,110]], p: [[122,206,84,{mv:[152,0,250]}]], f: [[250,'drone',80],[420,'rifle']] },
            { g: [[0,480],[100,90,186],[290,90,186]], hz: [{ k:'press', x:240, w:46, on:34, off:100 },{ k:'press', x:430, w:46, on:34, off:100, ph:60 }], f: [[145,'turret',186],[335,'elite',186]] },
            { g: [[0,80],[400,80]], p: [[96,194,60,FALL],[186,164,60,{mv:[0,44,190]}],[284,184,80]], f: [[325,'rifle',184],[200,'drone',70],[320,'drone',60],[440,'shield']], heart: [216,110] },
            { p: [[150,172,50],[250,172,50]], hz: [{ k:'jet', x:120, h:70, on:56, off:104 },{ k:'jet', x:220, h:70, on:56, off:104, ph:54 },{ k:'jet', x:325, h:70, on:56, off:104, ph:108 }], f: [[60,'mine'],[275,'rifle',172],[400,'nade'],[450,'mine']], pod: [60,'S'] },
            { g: [[0,130],[330,150]], p: [[140,200,66,{mv:[56,0,200]}],[262,176,60]], f: [[100,'run'],[292,'sniper',176],[390,'elite'],[450,'run']] },
            { g: [[0,480],[200,120,182]], hz: [{ k:'press', x:160, w:46, on:34, off:96 },{ k:'jet', x:370, h:76, on:56, off:100 }], f: [[260,'shield',182],[300,'nade',182],[430,'elite']], pod: [80,'R'] }
        ],
        arena: { p: [[70,174,84],[222,174,84]], wall: 440 }
    },
    {
        name: tx('GIẾNG THANG MÁY'), sub: tx('Giữ thang tới tầng trên cùng'), theme: 'shaft', kind: 'lift', below: 'pit', boss: 'duo',
        // Enemy, entry side (L, R or T for the ceiling), delay in ticks.
        waves: [
            [['run','L',0],['run','R',20],['run','L',60],['run','R',90]],
            [['drone','T',0],['drone','T',40],['rifle','R',60],['rifle','L',80]],
            [['leap','L',0],['leap','R',30],['nade','R',80],['run','L',110],['drone','T',130]],
            [['shield','R',0],['shield','L',50],['drone','T',90],['nade','R',120],['run','L',150]],
            [['elite','R',0],['run','L',40],['run','L',70],['run','R',110],['leap','T',140],['rifle','L',160]],
            [['mine','L',0],['mine','R',0],['mine','L',50],['mine','R',50],['leap','T',100],['nade','R',130]],
            [['elite','L',0],['elite','R',50],['drone','T',100],['drone','T',130],['shield','R',170],['leap','T',200]]
        ],
        pods: ['S','L','M'],
        arena: { p: [[56,172,92],[332,172,92],[194,124,92]] }
    },
    {
        name: tx('PHÒNG THÍ NGHIỆM'), sub: tx('Nằm né tia cao, nhảy qua tia thấp'), theme: 'lab', kind: 'base', boss: 'mind',
        rooms: [
            { cells: [[-.8,'gun'],[-.25,'hatch'],[.25,'hatch'],[.8,'gun']], foes: ['side','charge'], rate: 100 },
            { cells: [[-.9,'gun'],[-.45,'cell'],[0,'gun'],[.45,'cell'],[.9,'gun']], foes: ['side','roll'], rate: 96, bar: 210 },
            { cells: [[-.7,'gun'],[0,'hatch'],[.7,'gun']], foes: ['charge','roll','side'], rate: 84, bar: 180 }
        ]
    },
    {
        name: tx('PHÁO ĐÀI TỐI MẬT'), sub: tx('Đánh sập đầu não của mạng lưới gián điệp'), theme: 'fort', kind: 'side', below: 'pit', boss: 'orb',
        s: [
            { g: [[0,480],[280,200,190]], f: [[250,'run'],[340,'rifle',190],[430,'turret',190],[460,'run',190]], pod: [120,'S'] },
            { g: [[0,120,190],[200,100,190],[380,100,190]], p: [[126,160,60],[306,160,60]], f: [[250,'elite',190],[330,'drone',70],[430,'leap',190]] },
            { hz: [{ k:'press', x:150, w:46, on:34, off:86 },{ k:'jet', x:290, h:76, on:56, off:92 }], f: [[230,'shield'],[360,'nade'],[440,'elite']], pod: [40,'L'] },
            { g: [[0,90],[390,90]], p: [[106,196,66,{mv:[0,-46,180]}],[206,166,66,FALL],[300,184,70]], f: [[335,'sniper',184],[180,'drone',70],[280,'drone',60],[430,'shield']], heart: [238,112] },
            { g: [[0,480],[140,200,184],[200,80,144]], f: [[160,'turret',184],[240,'nade',144],[320,'rifle',184],[420,'mine'],[455,'mine']], pod: [60,'R'] },
            { g: [[0,170],[250,230]], p: [[165,190,90,FALL],[300,172,90]], f: [[130,'leap'],[345,'sniper',172],[330,'elite'],[440,'shield'],[400,'drone',70]] },
            { p: [[90,176,90],[220,134,90],[350,176,90]], f: [[135,'rifle',176],[265,'turret',134],[395,'nade',176],[380,'elite'],[450,'elite']], pod: [30,'M'] }
        ],
        arena: { p: [[50,176,90],[195,132,90],[340,176,90]] }
    }
];
