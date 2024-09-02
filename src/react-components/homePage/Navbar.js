import 'bootstrap/dist/css/bootstrap.min.css';
import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../auth/AuthContext';
import './style/Navbar.css';

const Navbar = () => {
  const auth = useContext(AuthContext);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    setIsAdmin(auth.isAdmin);

    const qs = new URLSearchParams(window.location.search);

    if (qs.has("auth_topic")) {
      setIsVerifying(true);
      auth.verify({ 
        topic: qs.get("auth_topic"), 
        token: qs.get("auth_token"), 
        payload: qs.get("auth_payload") 
      }).then(() => {
        setIsVerifying(false);
        window.location = '/';
      }).catch(() => {
        setIsVerifying(false);
      });
    }
  }, [auth]);

  return React.createElement(
    'nav',
    { className: 'navbar navbar-expand-lg navbar-dark bg-dark fixed-top' },
    React.createElement(
      'div',
      { className: 'container-fluid' },
      React.createElement(
        'a',
        { className: 'navbar-brand', href: 'https://zapaura.com' },
        'ZapAura Immersive World'
      ),
      React.createElement(
        'button',
        {
          className: 'navbar-toggler',
          type: 'button',
          'data-bs-toggle': 'collapse',
          'data-bs-target': '#navbarNav',
          'aria-controls': 'navbarNav',
          'aria-expanded': 'false',
          'aria-label': 'Toggle navigation'
        },
        React.createElement('span', { className: 'navbar-toggler-icon' })
      ),
      React.createElement(
        'div',
        { className: 'collapse navbar-collapse', id: 'navbarNav' },
        React.createElement(
          'ul',
          { className: 'navbar-nav ms-auto' },
          React.createElement(
            'li',
            { className: 'nav-item' },
            React.createElement(
              'a',
              {
                className: `nav-link ${window.location.pathname === '/' ? 'active' : ''}`,
                'aria-current': 'page',
                href: '/'
              },
              'Home'
            )
          ),
          React.createElement(
            'li',
            { className: 'nav-item' },
            auth.isSignedIn && !isVerifying
              ? React.createElement(
                  'a',
                  { href: '#', onClick: auth.signOut, className: 'nav-link' },
                  'Sign Out'
                )
              : React.createElement(
                  'a',
                  { href: '#', onClick: () => (window.location = '/signin'), className: 'nav-link' },
                  'Sign In'
                )
          ),
          isAdmin && !isVerifying &&
            React.createElement(
              'li',
              { className: 'nav-item' },
              React.createElement(
                'a',
                {
                  className: `nav-link ${window.location.pathname === '/admin' ? 'active' : ''}`,
                  href: '/admin'
                },
                'Admin-Dashboard'
              )
            ),
          isAdmin && !isVerifying &&
            React.createElement(
              'li',
              { className: 'nav-item' },
              React.createElement(
                'a',
                {
                  className: `btn btn-orange ${window.location.pathname === '/spoke' ? 'active' : ''}`,
                  href: '/spoke'
                },
                'Scene-Editor'
              )
            )
        )
      )
    )
  );
};

export default Navbar;