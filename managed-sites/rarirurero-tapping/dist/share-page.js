const value=new URL(location.href).searchParams.get('score');
if(value!==null&&/^\d{1,15}$/.test(value)&&Number.isSafeInteger(Number(value))){
 const score=document.getElementById('shared-score');
 score.textContent=Number(value).toLocaleString('ja-JP')+'ポイント獲得！';score.hidden=false;
}
