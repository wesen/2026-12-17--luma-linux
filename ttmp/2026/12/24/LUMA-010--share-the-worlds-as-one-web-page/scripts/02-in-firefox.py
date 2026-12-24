# Firefox, headless and with a profile of its own: does the single page open, begin and run?
import json,subprocess,sys,time,urllib.request,base64,threading,http.server,functools,shutil,os
page,out,prof=sys.argv[1:4]
h=functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=os.path.dirname(page)); web=http.server.ThreadingHTTPServer(('127.0.0.1',0),h); threading.Thread(target=web.serve_forever,daemon=True).start()
g=subprocess.Popen(['geckodriver','--port','4567','--profile-root',prof],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(2)
def ask(m,p,b=None):
    r=urllib.request.Request('http://127.0.0.1:4567'+p,method=m,data=None if b is None else json.dumps(b).encode(),headers={'content-type':'application/json'})
    try: return json.load(urllib.request.urlopen(r,timeout=60))['value']
    except urllib.error.HTTPError as e: return {'error':e.read().decode()[:400]}
s=None
try:
    v=ask('POST','/session',{'capabilities':{'alwaysMatch':{'moz:firefoxOptions':{'prefs':{'media.volume_scale':'0.0'},'args':['-headless','--width=1440','--height=900']}}}}); s=v.get('sessionId'); print(v.get('capabilities',{}).get('browserVersion'),v.get('error',''))
    js=lambda c:ask('POST',f'/session/{s}/execute/sync',{'script':c,'args':[]})
    ask('POST',f'/session/{s}/url',{'url':f'http://127.0.0.1:{web.server_port}/{os.path.basename(page)}'})
    for _ in range(30):
        if js('return !!(window.worlds&&worlds.gate)')is True: break
        time.sleep(.5)
    print('trouble:',js("return document.getElementById('trouble').textContent"),'| card:',js("const g=worlds.land.stage.constructor.card.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)"))
    b=ask('POST',f'/session/{s}/element',{'using':'css selector','value':'#gate button'}); ask('POST',f'/session/{s}/element/{list(b.values())[0]}/click',{})
    for t in range(12):
        time.sleep(2); r=js('const s=worlds.status;return [worlds.coming?1:0,worlds.light.now,s.fps,s.worlds,s.scale,s.chip,s.cost]'); 
        if t%3==2: print(2*t+2,'s',r)
    p=ask('GET',f'/session/{s}/screenshot'); open(out,'wb').write(base64.b64decode(p)) if isinstance(p,str) else print(p)
finally:
    if s: ask('DELETE',f'/session/{s}')
    g.terminate(); web.shutdown()
