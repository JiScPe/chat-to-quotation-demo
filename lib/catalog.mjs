export const catalogs = [
 {id:'office', icon:'▤', title:'เครื่องเขียน', subtitle:'Office supplies', samples:['ขอราคา กระดาษ A4 80 แกรม 2 รีม และปากกาลูกลื่นสีน้ำเงิน 6 ด้าม','ขอราคา แฟ้ม A4 3 เล่ม'], skus:[
 ['OF-A480','กระดาษ A4 80 แกรม','รีม',129,['กระดาษ A4 80 แกรม','A4 80 แกรม','A4 paper 80 gsm','80 gsm A4 paper','กระดาษ A4 80 gsm','A4 80 gsm','กระดาษ A4 80 กรัม','paper A4 80 gsm','A4 80 gsm paper']],
 ['OF-A470','กระดาษ A4 70 แกรม','รีม',105,['กระดาษ A4 70 แกรม','A4 70 แกรม','A4 paper 70 gsm','70 gsm A4 paper','กระดาษ A4 70 gsm','A4 70 gsm','กระดาษ A4 70 กรัม','paper A4 70 gsm','A4 70 gsm paper']],
 ['OF-PEN','ปากกาลูกลื่นสีน้ำเงิน','ด้าม',12,['ปากกาลูกลื่นสีน้ำเงิน','ปากกาน้ำเงิน','blue ballpoint pen','blue ballpoint pens','blue pen','blue pens']],
 ['OF-FILE','แฟ้ม A4','เล่ม',48,['แฟ้ม A4','A4 document folder','A4 document folders','A4 folder','A4 folders']]
 ]},
 {id:'packaging', icon:'◇',title:'บรรจุภัณฑ์',subtitle:'Packaging',samples:['ขอราคา กล่องไปรษณีย์เบอร์ B 5 ใบ และเทปใส 2 นิ้ว 2 ม้วน','ขอราคา บับเบิล 2 ม้วน'],skus:[
 ['PK-BOXB','กล่องไปรษณีย์เบอร์ B','ใบ',18,['กล่องไปรษณีย์เบอร์ B','กล่องเบอร์ B','size B postal box','size B postal boxes','B postal box']],
 ['PK-TAPE','เทปใส 2 นิ้ว','ม้วน',45,['เทปใส 2 นิ้ว','2-inch clear tape','2 inch clear tape','clear tape 2 inches']],
 ['PK-BUB','บับเบิล','ม้วน',89,['บับเบิล','bubble wrap']]
 ]},
 {id:'electrical',icon:'ϟ',title:'อุปกรณ์ไฟฟ้า',subtitle:'Electrical supplies',samples:['ขอราคา ปลั๊กพ่วง 3 ช่อง 2 อัน และสายไฟ THW 2.5 10 เมตร','ขอราคา ปลั๊กพ่วง 3 ช่อง 1 อัน'],skus:[
 ['EL-PLUG','ปลั๊กพ่วง 3 ช่อง','อัน',239,['ปลั๊กพ่วง 3 ช่อง','3-outlet power strip','3-outlet power strips','3 outlet power strip']],
 ['EL-THW','สายไฟ THW 2.5','เมตร',23,['สายไฟ THW 2.5','THW 2.5 wire','THW 2.5 cable']]
 ]}
];
export const noQuoteExample='กระดาษ A4 ยังมีของไหมครับ';

export const englishCatalogSamples={
 office:['Please quote A4 paper 80 gsm 2 reams and blue ballpoint pens 6 pens','Please quote A4 document folder 3 folders'],
 packaging:['Please quote size B postal box 5 boxes and 2-inch clear tape 2 rolls','Please quote bubble wrap 2 rolls'],
 electrical:['Please quote 3-outlet power strip 2 units and THW 2.5 wire 10 meters','Please quote 3-outlet power strip 1 unit']
};
export const englishSkuNames={
 'OF-A480':'A4 paper 80 gsm','OF-A470':'A4 paper 70 gsm','OF-PEN':'Blue ballpoint pen','OF-FILE':'A4 document folder',
 'PK-BOXB':'Size B postal box','PK-TAPE':'2-inch clear tape','PK-BUB':'Bubble wrap',
 'EL-PLUG':'3-outlet power strip','EL-THW':'THW 2.5 wire'
};
