// The 9:16 layout uses the same horizontal units as the landscape routes.
// Adapt the camera height, never the saved stage IDs or travel coordinates.
const width=1672, referenceHeight=width*16/9
const atlasRows=[
 [0.15,1],[.40,.96],[.66,1],[.86,.88],
 [.74,.69],[.49,.66],[.22,.73],[.12,.51],
 [.34,.39],[.63,.46],[.87,.32],[.69,.12],[.44,.02],[.19,.08]
]
export function portraitLayout(w,h,top,bottom){
 const scale=width/w
 const height=referenceHeight*(h/w)/(16/9)
 const iconScale=Math.max(1.15,Math.min(2.25,scale*.48))
 const first=Math.max(height*.31,top*scale+iconScale*196)
 const last=Math.min(height*.81,bottom*scale-65*iconScale)
 const span=Math.max(1,last-first)
 const points=atlasRows.map(([x,y])=>[width*x,first+y*span])
 function project([x,y],world){
  const fraction=world?(y-430)/272:(y-345)/300
  return [x,first+span*(.14+.77*Math.max(0,Math.min(1,fraction)))]
 }
 return {height,points,project,iconScale}
}

// A single illustration fills the viewport. The open ground absorbs most
// of the difference between tall phones and tablets, keeping the skyline intact.
export function paintPortrait(c,art,h){
 const top=Math.round(Math.min(h*.4,width*art.height/art.width*.31))
 const base=Math.round(Math.min(h*.22,width*art.height/art.width*.16))
 const sky=Math.round(art.height*.31),soil=Math.round(art.height*.84)
 c.drawImage(art,0,0,art.width,sky,0,0,width,top)
 c.drawImage(art,0,sky,art.width,soil-sky,0,top,width,h-top-base)
 c.drawImage(art,0,soil,art.width,art.height-soil,0,h-base,width,base)
}
