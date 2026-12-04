// --- localStorage: типы значений ---
localStorage.setItem('tmp_num', 25);
localStorage.setItem('tmp_bool', false);

console.log('typeof tmp_num  =', typeof localStorage.getItem('tmp_num'));   // string
console.log('typeof tmp_bool =', typeof localStorage.getItem('tmp_bool'));  // string
console.log('tmp_num  как число =', Number(localStorage.getItem('tmp_num'))); // 25
console.log('tmp_bool === "false"?', localStorage.getItem('tmp_bool') === 'false'); // true

console.log("'255' == 30 :", '255' == 30);     // false
console.log("'255' <  30 :", '255' < 30);      // false
console.log('Boolean("false") :', Boolean('false')); // true

localStorage.removeItem('tmp_num');
localStorage.removeItem('tmp_bool');
console.log('getItem после removeItem:', localStorage.getItem('tmp_num')); // null

// --- Cookie ---
document.cookie = 'p4_demo=ru; Path=/';
console.log('cookie создана:', document.cookie);
// Удаление:
document.cookie = 'p4_demo=ru; Path=/; Max-Age=0';
console.log('cookie после удаления:', document.cookie);