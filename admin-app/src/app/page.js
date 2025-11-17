// 'use client';
import styles from "./page.module.css";
import Navbar from "../components/components/Navbar";
import Login from "./login/page";


export default function Home() {
  return (
    <div className={styles.page}>
    
      <Navbar />
     <div style={{marginTop: "2rem"}}>
      <Login/>
     </div>
    </div>
  );
}
