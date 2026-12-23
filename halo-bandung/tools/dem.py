import math,io,urllib.request as U,numpy as np,concurrent.futures as F
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
LON0,LAT0=107.611,-6.907
KX=111320*math.cos(math.radians(LAT0));KZ=110574
def tile(z,x,y):
    b=U.urlopen(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png').read()
    a=np.array(Image.open(io.BytesIO(b)).convert('RGB')).astype(float); return a[...,0]*256+a[...,1]+a[...,2]/256-32768
def ll2p(lon,lat,z):
    n=2**z*256; return (lon+180)/360*n,(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n
def mosaic(lo0,la0,lo1,la1,z):
    x0,y1=ll2p(lo0,la0,z);x1,y0=ll2p(lo1,la1,z)
    X=range(int(x0//256),int(x1//256)+1);Y=range(int(y0//256),int(y1//256)+1)
    with F.ThreadPoolExecutor(16) as e: t=list(e.map(lambda p:tile(z,p[1],p[0]),[(y,x) for y in Y for x in X]))
    return np.vstack([np.hstack(t[i*len(X):(i+1)*len(X)]) for i in range(len(Y))]),X[0]*256,Y[0]*256
# city grid
m,ox,oy=mosaic(107.57,-6.95,107.65,-6.86,14)
GX,GZ,ST=-2200,-3600,40
xs=GX+np.arange(111)*ST; zs=GZ+np.arange(181)*ST
xx,zz=np.meshgrid(xs,zs); px,py=ll2p(LON0+xx/KX,LAT0-zz/KZ,14)
h=map_coordinates(m,[py-oy-.5,px-ox-.5],order=1,mode='nearest')
h1=gaussian_filter(h,1.6); h2=gaussian_filter(h,7)
np.savez('dem.npz',h1=h1,h2=h2)
print(h1.min(),h1.max(),[round(h1[i,55]) for i in range(0,181,15)])
# skyline
m,ox,oy=mosaic(107.1,-7.35,108.1,-6.45,10)
E0=725; bands=[(7e3,14e3),(14e3,24e3),(24e3,50e3)]; out=[]
for a,b in bands:
    r=np.arange(a,b,120); th=np.arange(720)/720*2*np.pi
    R,T=np.meshgrid(r,th); px,py=ll2p(LON0+R*np.sin(T)/KX,LAT0+R*np.cos(T)/KZ,10)
    e=map_coordinates(m,[py-oy-.5,px-ox-.5],order=1,mode='nearest')-E0-R*R/(2*6.371e6*1.15)
    out.append((e/R).max(1))
np.save('sky.npy',np.array(out)); 
for o in out: print([round(math.degrees(v),1) for v in o[::40]])
