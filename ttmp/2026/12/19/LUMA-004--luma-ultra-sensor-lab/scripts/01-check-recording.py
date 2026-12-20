"""One second of synthetic full-SBS data. No display, USB or user media."""
import json
from pathlib import Path
from subprocess import run, check_output
from tempfile import TemporaryDirectory

def probe(path):
    info=json.loads(check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_entries','stream=width,height,nb_frames,r_frame_rate','-of','json',path]))
    return info['streams'][0]

with TemporaryDirectory() as folder:
    master=Path(folder)/'sbs.mp4'
    eye=Path(folder)/'left.mp4'
    encoder=['-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p']
    base=['ffmpeg','-v','error']
    run(base+['-f','lavfi','-i','color=red:s=1920x1200:r=30:d=1',
        '-f','lavfi','-i','color=blue:s=1920x1200:r=30:d=1',
        '-filter_complex','hstack=inputs=2',*encoder,master],check=True)
    run(base+['-i',master,'-vf','crop=1920:1200:0:0',*encoder,eye],check=True)
    for path,width in [(master,3840),(eye,1920)]:
        stream=probe(path)
        print(path.name,stream)
        assert (stream['width'],stream['height'],stream['nb_frames'],stream['r_frame_rate'])==(width,1200,'30','30/1')
        for x in range(960,width,1920):
            rgb=check_output(base+['-i',path,'-vf',f'crop=2:2:{x}:600','-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-'])[:3]
            print(x,list(rgb))
            assert (rgb[0]>rgb[2])==(x==960)
