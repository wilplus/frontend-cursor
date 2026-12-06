"""Check that the header, message and native draft actually travel together on screen."""
import itertools
import os
from pathlib import Path
import subprocess
import cv2
import numpy as np
from PIL import Image
import imageio_ffmpeg

root = Path(os.environ["RUNNER_TEMP"])
dest = root / "navigation"
width = 360
fps = 8
ff = imageio_ffmpeg.get_ffmpeg_exe()
src = Image.open(dest / "Conversation after dismissal.png").convert("L")
height = 2 * round(src.height * width / src.width / 2)
def reference(name):
    with Image.open(dest / (name + ".png")) as image:
        return np.asarray(image.convert("L").resize((width, height), Image.Resampling.LANCZOS))
def template(base, x1, x2, y1, y2):
    x, stop = int(x1 * width), int(x2 * width)
    a, b = int(y1 * height), int(y2 * height)
    region = base[a:b, x:stop]
    energy = np.maximum(0, 170 - region.astype(np.int16)).sum(axis=1)
    peak = int(np.argmax(np.convolve(energy, np.ones(13), mode="valid")))
    y = a + peak - 2
    return (x, y, base[y:y + 17, x:stop])
closed = reference("Conversation after dismissal")
opened = reference("Native keyboard and draft")
header = template(closed, .045, .21, .078, .132)
body = template(closed, .075, .37, .207, .263)
docks = [template(closed,.18,.44,.855,.971), template(opened,.18,.44,.50,.65)]
def position(frame, t, low, high, ygap=4):
    x,y,img = t
    low, high = max(low, -x), min(high, width - x - img.shape[1])
    if high < low: return 0,-1
    zone = frame[y-ygap:y+img.shape[0]+ygap, x+low:x+high+img.shape[1]]
    response = cv2.matchTemplate(zone, img, cv2.TM_CCOEFF_NORMED)
    _, quality, _, peak = cv2.minMaxLoc(response)
    return low+peak[0], float(quality)
def has_launch(gray):
    if (gray[int(.10*height):int(.38*height)]<155).mean() > .001: return False
    if (gray[int(.65*height):int(.89*height)]<155).mean() > .001: return False
    crop=gray[int(.40*height):int(.62*height),int(.34*width):int(.66*width)]
    _, _, stats, centers = cv2.connectedComponentsWithStats((crop < 170).astype("uint8"))
    spots=[(cx,cy,w,h) for (_,_,w,h,area),(cx,cy) in zip(stats[1:],centers[1:]) if 3<=w<=32 and 3<=h<=32 and .65<=w/h<=1.5 and area>=8]
    for group in itertools.combinations(sorted(spots),3):
        a,b,c=group
        if max(x[1] for x in group)-min(x[1] for x in group)<3 and 4<=b[0]-a[0]<=32 and 4<=c[0]-b[0]<=32 and abs(c[0]-2*b[0]+a[0])<4: return True
    return False

cmd=[ff,"-v","error","-i",str(root/"navigation.mov"),"-an","-vf",f"fps={fps},scale={width}:{height}","-pix_fmt","rgb24","-f","rawvideo","pipe:1"]
stream=subprocess.Popen(cmd,stdout=subprocess.PIPE)
best=(-1,None,0,None)
launch=None
count=0
while True:
    data=stream.stdout.read(width*height*3)
    if len(data)!=width*height*3: break
    rgb=np.frombuffer(data,dtype=np.uint8).reshape((height,width,3))
    gray=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)
    if launch is None and has_launch(gray): launch=rgb.copy()
    delta,hscore=position(gray,header,int(.18*width),int(.60*width))
    if hscore>.76:
        _,mscore=position(gray,body,delta-5,delta+5)
        cscore=max(position(gray,t,delta-5,delta+5,ygap=8)[1] for t in docks)
        score=min(hscore,mscore,cscore)
        rank=score+.045*min(delta/width,.5)
        if rank>best[0]: best=(rank,rgb.copy(),count/fps,(delta,hscore,mscore,cscore))
    count+=1
if stream.wait()!=0: raise RuntimeError("Could not decode the simulator recording")
rank, shot, at, match=best
print("Continuous iPhone frames:",count,"best match:",match,"at",at,"seconds")
if shot is None or min(match[1:])<.77: raise RuntimeError("Could not verify the same horizontal movement in all three controls")
Image.fromarray(shot).save(dest/"During-back-swipe.png")
if launch is not None: Image.fromarray(launch).save(dest/"Cold-launch-mark.png")
subprocess.run([ff,"-v","error","-y","-ss",str(max(0,at-1.6)),"-i",str(root/"navigation.mov"),"-t","3.7","-vf","scale=576:-2","-c:v","libx264","-crf","20","-preset","veryfast","-pix_fmt","yuv420p","-an","-movflags","+faststart",str(dest/"Back-swipe.mp4")],check=True)
