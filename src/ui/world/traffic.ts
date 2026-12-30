import * as T from "three";
import { Workshop } from "./models";
import type { SceneSnapshot } from "./snapshot";

export function traffic(s:SceneSnapshot) {
  const group=new T.Group();
  const train=new Workshop(), ship=new Workshop(), truck=new Workshop();
  const paint=s.fastTrain?0xf3f5ed:s.electricTrain?0x286257:0x323b3e;
  for(let i=0;i<4+s.rail;i++){
    const x=-i*1.47;
    train.box(x,.65,4,1.37,.52,.7,i===0 || s.electricTrain?paint:0x924931);
    train.box(x,.86,4,1.34,.09,.72,s.fastTrain?0x235483:0x514b43);
    for(let j=0;j<3;j++)train.box(x-.45+j*.45,.72,4.36,.3,.17,.04,0xb3d5d6);
  }
  if(!s.electricTrain)train.box(.42,1.11,4,.21,.47,.21,0x2d3437);
  ship.box(0,.1,0,1.06,.43,2.92,0x914431);
  ship.box(0,.35,0,1.13,.16,2.89,0x384853);
  ship.box(0,.72,-.89,.84,.64,.72,0xf9efdc);
  ship.box(0,1.22,-.88,.14,.41,.14,0x333737);
  for(let i=0;i<s.shipping;i++)ship.box(0,.55+Math.floor(i/3)*.28,.06+i%3*.48,.9,.26,.44,i%2?0xbb6a42:0x407797);
  truck.box(0,.41,.76,.93,.38,.4,0x426051);
  truck.box(.31,.63,.76,.32,.3,.4,0xa13421);
  const rail=train.finish(),boat=ship.finish(),car=truck.finish();
  group.add(rail,boat,car);
  const steam = new T.InstancedMesh(new T.DodecahedronGeometry(.5),new T.MeshBasicMaterial({color:0xfaf3dd,transparent:true,opacity:.38,depthWrite:false}),12);
  steam.frustumCulled=false;
  group.add(steam);
  const cloud=new T.Object3D();
  function move(t:number) {
    rail.position.x=((t*(s.fastTrain?6:s.electricTrain?4:2.9)+24)%62)-27;
    boat.position.z=(t*(.88+s.shipping*.14)+28)%50-25;
    boat.position.x=13.66+Math.sin(boat.position.z*.25)*.61;
    car.position.x=(t*(2.3+s.roads*.6)+9)%34-24;
    car.visible=car.position.x<10;
    steam.count=s.power*4;
    for(let i=0;i<steam.count;i++){
      const phase=(t*.42+i/12)%1;
      cloud.position.set(5.36+i%2*1.06+phase*1.9,4.57+phase*2,-9-phase*.54);
      cloud.scale.setScalar(.23+phase*.72);
      cloud.updateMatrix();
      steam.setMatrixAt(i,cloud.matrix);
    }
    steam.instanceMatrix.needsUpdate=true;
  }
  return {group,move};
}
