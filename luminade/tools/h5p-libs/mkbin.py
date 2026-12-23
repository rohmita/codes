import sys,os,json,gzip,struct;sys.argv=['x'];sys.path.insert(0,'.')
from pack import idx,blobs
first={}
for s in idx:
    for d,v in idx[s].items():
        for p,h in v['files'].items(): first.setdefault(h,(p.rsplit('.',1)[-1],p.split('/')[-1],d))
order=sorted(blobs,key=lambda h:first[h]);n={h:i for i,h in enumerate(order)}
index={'sizes':[len(blobs[h]) for h in order],'sets':{s:{d:{p:n[h] for p,h in v['files'].items()} for d,v in L.items()} for s,L in idx.items()}}
h=json.dumps(index,separators=(',',':')).encode()
raw=struct.pack('<I',len(h))+h+b''.join(blobs[x] for x in order)
out='/home/user/codes/luminade/vendor/h5p-libs.bin.gz'
open(out,'wb').write(gzip.compress(raw,9,mtime=0));print(os.path.getsize(out))
L=[]
for s,R in(('new','libs'),('old','legacy')):
    L.append(f'\n[{"Moodle terbaru (H5P core 1.28)" if s=="new" else "Moodle lama (H5P core 1.24 ke bawah)"}]')
    for d in sorted(idx[s]):
        j=json.load(open(f'{R}/{d}/library.json'));L.append(f"{j['machineName']} {j['majorVersion']}.{j['minorVersion']}.{j['patchVersion']} | lisensi: {j.get('license') or 'tidak dicantumkan di library.json'} | {j.get('author','')}")
open('/home/user/codes/luminade/vendor/LIBRARIES.txt','w').write('Library H5P yang dibundel di Luminade, dengan lisensi menurut library.json masing-masing.\n'+'\n'.join(L)+'\n')
