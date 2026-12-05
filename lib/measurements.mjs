export const englishNumbers=Object.freeze(Object.fromEntries('one two three four five six seven eight nine ten'.split(' ').map((word,index)=>[word,index+1])));
export const englishUnits=Object.freeze({
 ream:'รีม',reams:'รีม',roll:'ม้วน',rolls:'ม้วน',sheet:'แผ่น',sheets:'แผ่น',
 piece:'ชิ้น',pieces:'ชิ้น',box:'ใบ',boxes:'ใบ',pen:'ด้าม',pens:'ด้าม',
 folder:'เล่ม',folders:'เล่ม',unit:'อัน',units:'อัน',meter:'เมตร',meters:'เมตร',metre:'เมตร',metres:'เมตร'
});
