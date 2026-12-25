function cap_D(){
   line('M35 20V122',cocoa,12);line('M35 20V118','#fbb857',6);
   at(35,23,-motion*8,1,()=>shape('M0 -5Q24 -15 49 -4L37 2L45 10Q22 3 0 11Z','#ff7155',cocoa));
   dot(35,15,6,brass,cocoa);
   body('M43 30C103 27 149 69 133 109L42 109Q53 69 43 30Z',67,43,104,navy);
   shape('M48 34Q114 39 127 86Q111 64 55 55Z',snow,null);
   icing('M50 63Q54 81 49 98',3);
   at(78,117,-5*motion,1,()=>{shape('M-65 -11Q0 -5 66 -17Q53 19 12 22H-18Q-49 20 -65 -11Z',fade(-11,22,'#ffb865','#d24840','#783655'),cocoa,3);
     line('M-55 -4Q0 3 55 -10',snow,4);for(const x of [-35,0,35])dot(x,7-x*.06,5,brass,cocoa,2)});
   line('M13 139Q24 147 35 139T57 139T79 139T101 139T123 139T145 139',deep,5);
   finishFace(82,77,.83,'peak',-4,[80,54,.72,-3],[84,101,.73,-3]);
 }
