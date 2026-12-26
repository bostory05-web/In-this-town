import subprocess as sp,sys
from PIL import Image,ImageDraw,ImageFont
D,O=sys.argv[1:]
L=[('cb_teller','EXCITED STORYTELLER','Chatterbox'),('cb_host','BRIGHT AND UPBEAT','Chatterbox'),('cb_narrator','WARM STORYTELLER','Chatterbox'),('cb_streamer','HIGH AND YOUNG','Chatterbox'),('su_M1','LIVELY MAN','Supertonic M1'),('su_M4','CALM MAN','Supertonic M4'),('su_M5','DEEP MAN','Supertonic M5'),('po_javert','VERY DEEP, SLOW','Pocket TTS Javert'),('ko_am_puck','PLAYFUL MAN','Kokoro Puck'),('ko_am_fenrir','STRONG MAN','Kokoro Fenrir')]
C=['#3B6FE0','#E0523B','#2E9E6B','#8A4FD0','#D98A1E']
F=lambda s:ImageFont.truetype(D+'/anton.ttf',s)
ps=[]
for i,(n,a,b) in enumerate(L,1):
    im=Image.new('RGB',(1080,1920),C[(i-1)%5]);d=ImageDraw.Draw(im)
    d.text((540,800),str(i),font=F(620),fill='#FFE600',anchor='mm',stroke_width=18,stroke_fill='black')
    d.text((540,1290),a,font=F(110),fill='white',anchor='mm',stroke_width=8,stroke_fill='black'); d.text((540,1430),b,font=F(64),fill='white',anchor='mm')
    im.save(f'{D}/c{i}.png'); k=b.replace(' ','_')
    sp.run(['ffmpeg','-v','error','-y','-i',f'{D}/f_{n}.wav','-b:a','192k',f'{O}/{i:02d}_{k}{"_"+n[3:] if n[:2]=="cb" else ""}.mp3'],check=True)
    ps.append(sp.Popen(['ffmpeg','-v','error','-y','-loop','1','-framerate','30','-i',f'{D}/c{i}.png','-i',f'{D}/f_{n}.wav','-af','adelay=350,apad=pad_dur=0.5','-c:v','libx264','-preset','veryfast','-tune','stillimage','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-t',str(float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{D}/f_{n}.wav']))+.85),f'{D}/v{i}.mp4']))
for p in ps: assert p.wait()==0
open(D+'/l.txt','w').write(''.join(f"file 'v{i}.mp4'\n" for i in range(1,11)))
sp.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',D+'/l.txt','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',O+'/10_voices_reel.mp4'],check=True)
