import numpy as np,wave
sr=48000
y=np.zeros((sr*83,2))
def note(start,f,level=.025,tail=.32,pan=0):
 i=int(start*sr)
 t=np.arange(min(int(tail*7*sr),len(y)-i))/sr
 x=level*(1-np.exp(-500*t))*np.exp(-t/tail)*(np.sin(6.283185*f*t)+.23*np.sin(6.283185*f*2.013*t)*np.exp(-7*t))
 y[i:i+len(t)]+=x[:,None]*[1-pan,1+pan]
for i in range(142):
 t=1+i*.5
 if 30<t<34:continue
 note(t,[146.83,220,293.66,329.63,440,329.63,293.66,220][i%8],.014 if i%4 else .029,.29,.19*(-1)**i)
 if not i%8:note(t,73.42,.038,1.33)
for i,t in enumerate([.08,1,1.92,8,15.8,17.7,20.65,23.15,34,38.6,39.05,44,51.3,56,56.55,57.1,60.7,61.35,64,69,71]):
 note(t,([593,726,873][i] if i<3 else [587,734,880][i%3]),.048,.13,(-1)**i*.36 if i<3 else 0)
note(38.6,110,.09,.24)
note(39.2,1174,.043,.7)
note(82,880,.054,.32)
with wave.open('score.wav','wb') as out:
 out.setparams((2,2,sr,0,'NONE','NONE'));out.writeframes((y*32767).astype('<i2').tobytes())
