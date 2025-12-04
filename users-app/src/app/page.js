// 'use client';
import styles from "./page.module.css";
import HomePage from "./Home";
import Navbar from "../components/components/Navbar";
import Footer from "../components/components/Footer";


export default function Home() {
  return (
    <div className={styles.page}>
    
      <Navbar />
     <div style={{marginTop: "2rem"}}>
      <HomePage/>
      
     </div>
      <Footer />
    </div>
  );
}
