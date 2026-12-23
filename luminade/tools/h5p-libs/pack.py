import json,os,hashlib,re,gzip,lzma,io,tarfile,collections
OKX=set('js css json png jpg jpeg gif bmp tif tiff svg eot ttf woff woff2 otf webm mp4 ogg mp3 m4a wav txt pdf rtf md vtt gltf glb'.split())
ROOT={'new':'libs','old':'legacy'}
def deps(j):
    return [f"{q['machineName']}-{q['majorVersion']}.{q['minorVersion']}" for t in('preloadedDependencies','dynamicDependencies','editorDependencies') for q in j.get(t,[])]
def keep(d,root):
    j=json.load(open(root+'/library.json'));ref={x['path'] for x in j.get('preloadedJs',[])+j.get('preloadedCss',[])}
    refd={r.split('/')[0] for r in ref if '/' in r}
    out=[]
    for a,ds,fs in os.walk(root):
        rel=os.path.relpath(a,root);rel='' if rel=='.' else rel+'/'
        ds[:]=[x for x in ds if not x.startswith('.') and x not in('node_modules','test','tests','demo','demos','docs','__tests__','coverage','build') or (x in refd)]
        if rel=='':
            for bad in('src','scripts','scss','entries','tools','bin','samples','app'):
                if bad in ds and bad not in refd and d not in('jQuery.ui-1.10',): 
                    ds.remove(bad); dropped.append(d+'/'+bad)
        for f in fs:
            p=rel+f
            if p in ref: out.append(p);continue
            x=f.rsplit('.',1)[-1].lower()
            if f.startswith('.') or x not in OKX or f.endswith('.map'):continue
            if rel=='' and (f in('package.json','package-lock.json','npm-shrinkwrap.json','composer.json','tsconfig.json') or f.startswith('webpack') or f.startswith('babel') or f.startswith('eslint') or f=='postcss.config.js' or re.match(r'(README|CHANGELOG|CONTRIBUTING)',f,re.I)):continue
            out.append(p)
    return j,out
dropped=[]
roots='InteractiveBook InteractiveVideo QuestionSet Dialogcards ImageHotspots Column MultiChoice TrueFalse Blanks AdvancedText Text Image Video Accordion Table Nil IVHotspot'.split()
blobs={};order=[];idx={}
for s,R in ROOT.items():
    ds=os.listdir(R);q=[max([d for d in ds if d.startswith('H5P.'+r+'-')],key=lambda d:[int(x) for x in d.split('-')[1].split('.')]) for r in roots]
    seen={}
    while q:
        d=q.pop()
        if d in seen:continue
        if not os.path.isdir(R+'/'+d):print('MISSING',s,d);continue
        j,fs=keep(d,R+'/'+d);files={}
        for p in sorted(fs):
            b=open(f'{R}/{d}/{p}','rb').read()
            if len(b)==0 and not p.endswith(('.js','.css')): continue
            h=hashlib.sha1(b).hexdigest()
            if h not in blobs: blobs[h]=b
            files[p]=h
        for r in j.get('preloadedJs',[])+j.get('preloadedCss',[]):
            if r['path'] not in files:print('nofile',s,d,r['path'])
        seen[d]={'deps':deps(j),'files':files}
        q+=deps(j)
    idx[s]=seen
if __name__=='__main__':
    print(sorted(dropped))
    print({s:len(v) for s,v in idx.items()},len(blobs),sum(map(len,blobs.values()))//1024)
    sz=collections.Counter()
    for s in idx:
        for d,v in idx[s].items():
            for p,h in v['files'].items(): sz[(s,d,p.split('/')[0] if '/' in p else '')]+=len(blobs[h])
    for k,v in sz.most_common(25):print(k,v//1024)
    ex=lambda h:0
    seqs={}
    for s in idx:
        for d,v in idx[s].items():
            for p,h in v['files'].items(): seqs.setdefault(h,(p.rsplit('.',1)[-1],p.split('/')[-1],d))
    allb=b''.join(blobs[h] for h in sorted(blobs,key=lambda h:seqs[h]))
    print('gz',len(gzip.compress(allb,9))//1024,'xz',len(lzma.compress(allb,preset=9))//1024)
