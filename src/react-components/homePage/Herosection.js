import React, { useEffect } from 'react';
import './style/Herosection.css';
import { createAndRedirectToNewHub } from '../../utils/phoenix-utils';

const HeroSection = () => {
  useEffect(() => {
    console.log("HeroSection mounted");
  }, []);

  const handleExploreClick = () => {
    console.log("Explore button clicked");
    createAndRedirectToNewHub(null, null, true);
  };

  return React.createElement(
    'header',
    { className: 'hero-section' }, // The background image will be set in the CSS
    React.createElement(
      'div',
      { className: 'hero-content' },
      React.createElement(
        'h1',
        { className: 'company-name' },
        'ZapAura'
      ),
      React.createElement(
        'p',
        { className: 'tagline' },
        'Explore, connect, create: The Metaverse Awaits'
      ),
      React.createElement(
        'button',
        {
          onClick: handleExploreClick,
          className: 'btn btn-primary explore-button'
        },
        'Try Demo'
      )
    )
  );
};

export default HeroSection;
