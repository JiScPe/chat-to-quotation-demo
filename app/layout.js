import './style.css';
import {Toaster} from '@/components/ui/sonner';
export const metadata={title:'Quote Desk · เดโมใบเสนอราคา',description:'อ่านข้อความและสร้างร่างจากแคตตาล็อกตัวอย่าง'};
export default function Layout({children}){return <html lang="th"><body>{children}<Toaster position="bottom-right" closeButton /></body></html>}
