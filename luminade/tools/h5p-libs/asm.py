import json,os,subprocess,shutil
O='legacy';shutil.rmtree(O,ignore_errors=True);os.makedirs(O)
for e in json.load(open('legacy.json')):
    d=f"{O}/{e['name']}-{e['v'][0]}.{e['v'][1]}";os.makedirs(d)
    a=subprocess.Popen(['git','-C',e['repo'],'archive',e['ref']],stdout=subprocess.PIPE)
    subprocess.run(['tar','x','-C',d],stdin=a.stdout,check=True)
for n in('H5P.TextUtilities-1.3','H5P.SimpleMultiChoice-1.1'): shutil.copytree('libs/'+n,O+'/'+n)
