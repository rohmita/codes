import json,os,sys
for S in('legacy','libs'):
    print('=====',S);lib={}
    for d in os.listdir(S):
        j=json.load(open(f'{S}/{d}/library.json'));lib[d]=j
        for f in j.get('preloadedJs',[])+j.get('preloadedCss',[]):
            if not os.path.exists(f"{S}/{d}/{f['path']}"): print('nofile',d,f['path'])
        if d.startswith('H5P') and S=='legacy':
            for t in('preloadedDependencies','dynamicDependencies','editorDependencies'):
                for q in j.get(t,[]):
                    k=f"{q['machineName']}-{q['majorVersion']}.{q['minorVersion']}"
                    if not os.path.isdir(S+'/'+k):print('nodep',d,k)
    want='Column MultiChoice TrueFalse Blanks AdvancedText Text Image Video Audio Accordion Table Dialogcards ImageHotspots InteractiveVideo QuestionSet Nil IVHotspot GoToQuestion Link'.split()
    def opts(o,acc):
        if isinstance(o,dict):
            if o.get('type')=='library': acc.append((o.get('name'),[x if isinstance(x,str) else x.get('name') for x in o.get('options',[])]))
            for v in o.values(): opts(v,acc)
        elif isinstance(o,list):
            for v in o: opts(v,acc)
    for d in sorted(lib):
        if d.split('-')[0] in ('H5P.InteractiveBook','H5P.Column','H5P.InteractiveVideo','H5P.QuestionSet','H5P.ImageHotspots','H5P.Accordion','H5P.MultiChoice'):
            a=[];opts(json.load(open(f'{S}/{d}/semantics.json')),a)
            for n,o in a:
                print(d,n,[ x[4:]+('' if os.path.isdir(S+'/'+x.replace(' ','-')) else ' MISS') for x in o if x.split(' ')[0][4:] in want])
