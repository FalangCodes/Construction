"use client";
import './Footer.css'

export default function Footer() {
    return (
        <footer id='contact_footer'>
            <div className='container'>
            <div className='row justify-content-evenly'>
                <div className='col-4'>
                    <h4 className='heading'>Find Us At</h4>
                    20 Sand du Plessis Street
                    <br/>
                    Estoire,Bloemfontein
                    <br/>
                    9301
                    <br/>
                    South Africa

                    <br/>
                    <br/>
                    <h6>Email: <a className='links' href="mailto:info@bbtconstruction.co.za"> info@bbtconstruction.co.za</a></h6>
                    <h6>Phone: <a className='links' href="tel:+27826382745"> 082 638 2745</a></h6>
                    
                </div>
                <div className='col-3'>
                    <h4 className='heading'>Quick Links</h4>
                    <ul className="nav flex-column">
                        <li className="nav-item">
                            <a className="links" href="/#about">About</a>
                        </li>
                        <li className="nav-item">
                            <a className="links" href="/#services">Services</a>
                        </li>
                        <li className="nav-item">
                            <a className="links" href="/#gallery">Gallery</a>
                        </li>
                        <li className="nav-item">
                            <a className="links" href="/#FAQs">FAQ's</a>
                        </li>
                        <li className="nav-item">
                            <a className="links" href="/#Contact_us">Contact</a>
                        </li>
                    </ul>
                </div>
                <div className='col-4'>
                    <h4 className='heading'>BBT Group</h4>
                    <p>
              BBT Group is a well-established construction company based in Bloemfontein,
              South Africa, with over 11 years of experience delivering reliable and
              professional infrastructure solutions.
                        </p>
                </div>
            </div>
            </div>
            <div className='copyright text-center'>
                <br/>
                Copyright © 2025 BBTGroup. ALL Rights Reserved.
                <br/>
                <br/>
            </div>     
        </footer>
    )
}