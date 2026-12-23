// Three fixed pixel layers. Only the sky traffic, lights and clouds change between frames.
(() => {
    const canvas = document.getElementById('night-city');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const sky = document.createElement('canvas'), city = document.createElement('canvas'), moon = document.createElement('canvas');
    let w, h, pen, stars, beacons, clouds, tick = 0, timer;
    const rect = (x,y,a,b,c) => {
        pen.fillStyle = c;
        pen.fillRect(Math.floor(x),Math.floor(y),Math.floor(a),Math.floor(b));
    };
    function paint() {
        const scale = Math.max(2, Math.round(innerWidth / 470));
        w = canvas.width = sky.width = city.width = moon.width = Math.ceil(innerWidth / scale);
        h = canvas.height = sky.height = city.height = moon.height = Math.ceil(innerHeight / scale);
        let seed = 371;
        const random = n => {
            seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
            return Math.floor(seed / 4294967296 * n);
        };
        stars = []; beacons = []; clouds = [];
        pen = sky.getContext('2d');
        // Banded colours and ordered dithering in place of smooth fades.
        const bands = ['#030c12','#06161f','#09222c','#0e3440','#124652','#24606a','#407c7c','#eba765'];
        bands.forEach((c,i)=>{
            const top = Math.floor(h * [0,.13,.26,.39,.49,.59,.66,.73][i]);
            rect(0,top,w,h,c);
            if (i) for (let x=0;x<w;x+=2) {
                rect(x,top,1,1,bands[i-1]);
                if (x%4===0) rect(x+1,top-2,1,1,c);
            }
        });
        for(let i=0;i<w*h/680;i++) {
            const x=random(w), y=random(h*.58);
            rect(x,y,1,1,['#578a89','#325464','#ede1be'][random(3)]);
            if(i%8===0) stars.push([x,y,random(58)]);
        }
        const r=Math.max(8,Math.floor(Math.min(w*.054,h*.082)));
        // Narrower windows push the moon to the edge, clear of the logo and headings.
        const mx=Math.floor(w*(innerWidth<=1180 ? .93 : .864)), my=Math.floor(h*(innerWidth<=760 && h>w ? .1 : .264));
        pen=moon.getContext('2d');
        for(let y=-r;y<=r;y++){
            const dx=Math.floor(Math.sqrt(r*r-y*y));
            rect(mx-dx,my+y,dx*2+1,1,'#e8bd7c');
            if(dx>1 && y<r-2) rect(mx-dx,my+y,dx*2-2,1,'#ffedbd');
        }
        for(let j=0;j<8;j++) rect(mx+random(r)-r*.58,my+random(r)-r*.42,random(4)+1,1,'#f1d69c');
        for(let i=0;i<12;i++) clouds.push([random(w+90),random(h*.42)+h*.18,random(41)+24,2+random(4)]);
        pen=city.getContext('2d');
        function blocks(depth,color,rim,lights) {
            for(let x=-8;x<w;){
                const width=10+random(17);
                const edge=Math.abs(x/w-.5)*2;
                const height=Math.floor(h*depth*(.63+random(6)*.07+edge**4*.35));
                const y=h-height;
                rect(x,y,width,height,color);
                rect(x,y,width,1,rim);
                rect(x+2,y-3,width/2,3,color);
                if(random(3)===1) {
                    rect(x+5,y-12,1,12,color);
                    beacons.push([x+5,y-13,random(25)]);
                }
                for(let j=4;j<height;j+=5) for(let k=2;k<width-2;k+=4)
                    if(random(6)>1) rect(x+k,y+j,2,2,lights[random(lights.length)]);
                x+=width+random(3);
            }
        }
        blocks(.39,'#19505a','#4d8480',['#27616a','#2f6d70','#b59765']);
        blocks(.31,'#0b303e','#28606a',['#1a4850','#24515b','#a17b4a','#123746']);
        blocks(.24,'#06141d','#15404b',['#efae53','#15303c','#ffdc8c','#264853','#132432']);
        // Steel radio mast and its aerial.
        const mast=Math.floor(.104*w), base=Math.floor(h*.83), height=Math.floor(Math.min(h*.46,w*.34));
        for(let j=0;j<height;j++) {
            const a=Math.floor(j*.14)+1, y=base-height+j;
            rect(mast-a,y,2,1,'#051722');rect(mast+a,y,2,1,'#051722');
            if(j%11===0)rect(mast-a-2,y,a*2+6,2,'#061722');
            rect(mast-a+(j%11)*a/5.5,y,1,1,'#0b2530');
            rect(mast+a-(j%11)*a/5.5,y,1,1,'#0b2530');
        }
        rect(mast,base-height-16,1,18,'#051722');
        rect(mast-5,base-height-3,12,3,'#06141d');
        beacons.push([mast,base-height-17,0]);
        for(let x=0;x<w;x+=9)rect(x,h-12,1,9,'#030b10');
        rect(0,h-13,w,1,'#030b10');rect(0,h-5,w,5,'#030b10');
        refresh();
    }
    function frame() {
        pen=ctx;
        pen.drawImage(sky,0,0);
        // Without wide margins the moon would sit behind the in-game text, so there only the menus show it.
        if (innerWidth>1100 || innerWidth>=350 && document.querySelector('.menu-page.active,#contra-select-screen.active')) pen.drawImage(moon,0,0);
        for (const [x,y,p] of stars) if((tick+p)%58<6) {
            rect(x-1,y,3,1,'#a5d3c9');rect(x,y-1,1,3,'#fff5d6');
        }
        for (const [start,y,width,speed] of clouds) {
            const x=(start+Math.floor(tick/speed))%(w+90)-90;
            const c=y>h*.44?'#123842':'#16303a';
            rect(x,y,width,1,c);rect(x+8,y-2,width*.59,2,c);rect(x+16,y-4,width*.22,2,c);
        }
        const aircraft=(tick*2)%(w+190)-48, ay=Math.floor(h*.355);
        if(aircraft<w+40) {
            rect(aircraft-14,ay,21,1,'#06131c');rect(aircraft-4,ay-2,9,5,'#040e14');
            rect(aircraft-15,ay-3,2,4,'#06131c');rect(aircraft+2,ay-1,3,2,'#9ed7cd');
            rect(aircraft,ay-4,1,2,'#06131c');rect(aircraft-(tick%2?9:4),ay-5,tick%2?19:9,1,'#040e14');
            rect(aircraft-3,ay+3,8,1,'#06131c');
            if(tick%10<4) rect(aircraft-15,ay-4,2,1,'#ff5b40');
        }
        pen.drawImage(city,0,0);
        for(const [x,y,p] of beacons) rect(x,y,2,1,(tick+p)%25<10?'#ff5940':'#702c29');
    }
    function refresh() {
        clearInterval(timer);
        frame();
        if(!still.matches && !document.hidden && document.querySelector('.menu-page.active,#contra-select-screen.active') &&
           !document.querySelector('#chase-screen.active')) timer=setInterval(()=>{tick++;frame();},100);
    }
    const observer = new MutationObserver(refresh);
    document.querySelectorAll('.menu-page,#chase-screen,#contra-select-screen').forEach(el => observer.observe(el, {attributes:true,attributeFilter:['class']}));
    still.addEventListener('change',refresh);
    document.addEventListener('visibilitychange',refresh);
    let resize;
    window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(paint,120);});
    paint();
})();
