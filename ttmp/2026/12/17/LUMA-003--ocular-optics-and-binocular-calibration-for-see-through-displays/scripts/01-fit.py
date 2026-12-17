"""Central symmetric ray model. No human or device measurements."""
import numpy as np
f = np.hypot(960,600)/np.tan(np.deg2rad(26))
b = .063
a = f*b/2
print('f, a', f, a)
for x in [0, a/4, 71,72,73,74]:
    print('X, degrees, q_parallel, q_four, implied q0 if matched at 1 m', x, np.degrees(2*np.arctan(x/f)), x/a, .25+x/a,1-x/a)
for q0 in [.25,0]:
    for distances in [[1,1.25,1.5],[1,2,4]]:
        u=1/np.repeat(distances,4)
        H=np.column_stack([u,np.ones(len(u))])
        truth=a*(u-q0)/(1+(b/2)**2*u*q0)
        cov=.5*np.linalg.inv(H.T@H) # independent 1 px per eye, X = (L-R)/2
        print('q0, D, SE slope & intercept',q0,distances,np.sqrt(cov.diagonal()))
        for label,y in [('exact',truth),('rounded',np.rint(truth)),('bias',truth+2)]:
            m,c=np.linalg.lstsq(H,y,rcond=None)[0]
            print(label,'m,c,q0,max residual',m,c,-c/m,max(abs(y-H@[m,c])))
