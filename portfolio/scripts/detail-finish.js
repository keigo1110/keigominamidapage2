// Mirror the actual cyclic order, even when a destination is behind the globe.
function finishDetail(view,index){
  const pins=view.querySelectorAll('.pin'),n=pins.length
  if(n<2)return
  pins.forEach((pin,i)=>{
    pin.toggleAttribute('data-next',i===(index+1)%n)
    pin.toggleAttribute('data-prev',i===(index+n-1)%n)
  })
}
