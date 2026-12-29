// Everything here is kept in this browser, on this device. Some browsers refuse to save, for
// example with cookies blocked, so what they turn down is held until the page closes.
const unsaved={}
export function load(key){
  if(key in unsaved)return unsaved[key]
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
export function save(key,value){
  try{
    localStorage.setItem(key,JSON.stringify(value))
    delete unsaved[key]
    return true
  }catch{
    unsaved[key]=value
    return false
  }
}
