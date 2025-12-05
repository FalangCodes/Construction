'use client'; // Required for hooks and context
import Navbar from "../../components/components/navbar/Navbar";
import Sidebar from "../../components/components/sidebar/Sidebarr";
import styles from "./Layout.module.css";
import { AuthProvider } from "../../context/AuthContext"; // 1. Import AuthProvider
import SessionTimeout from "../../components/components/SessionTimeout";

export default function Layout({ children }) {
  return (
    <SessionTimeout>
      {/* --- THIS IS THE FIX --- */}
      {/* Wrap everything that needs user data in the AuthProvider */}
      <AuthProvider>
        <div className={styles.container}>
          <Navbar/>
          
          <div className={styles.dashView}>
           <div className={styles.sideNav}>
            <Sidebar/>
            </div> 

            <div className={styles.content}>
            <main className={styles.mainContent}>{children}</main>
            </div>

          </div>
        </div>
      </AuthProvider>
    </SessionTimeout>
  ); 
}