import React, { useEffect, useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './style/Imagegallery.css';
import heroImage from '../../assets/images/devices_icon.png'; // Assuming this is your hero image path
import { usePublicRooms } from '../home/usePublicRooms'; // Adjust the import path as needed
import { scaledThumbnailUrlFor } from '../../utils/media-url-utils'; // Ensure this path is correct

const ImageGallery = () => {
  const { results: publicRooms } = usePublicRooms();
  const [roomsData, setRoomsData] = useState([]);

  useEffect(() => {
    if (publicRooms && publicRooms.length > 0) {
      const formattedRooms = publicRooms.map((room) => {
        const url = `/hub.html?hub_id=${room.id}`;  // Construct the desired URL format
        console.log(`Room URL: ${url}`);  // Log the URL for debugging

        return {
          img: scaledThumbnailUrlFor(room.images?.preview?.url || heroImage),  // Use room image or a default image
          url,  // Assign the constructed URL
          title: room.name || "Untitled Room", 
        };
      });
      setRoomsData(formattedRooms);
    }
  }, [publicRooms]);

  return React.createElement(
    'div',
    { id: 'gallery', className: 'introtitle' },
    React.createElement(
      'div',
      { className: 'gallery-header' },
      React.createElement('span', { className: 'expmessage' }, 'Experiences made for'),
      React.createElement('img', { src: heroImage, alt: 'Hero', className: 'below-title-image' }),
      React.createElement('h1', { className: 'introtitle_' }, 'Explore and uncover the hidden worlds of space')
    ),
    React.createElement(
      'div',
      { className: 'gallery-container' },
      roomsData.map((room, index) =>
        React.createElement(
          'a',
          {
            href: room.url,
            key: index,
            target: '_blank',
            rel: 'noopener noreferrer',
            className: 'gallery-card'
          },
          React.createElement(
            'div',
            { className: 'gallery-card-inner' },
            React.createElement('img', { src: room.img, alt: `Room ${index + 1}`, className: 'card-image' }),
            React.createElement('div', { className: 'gallery-card-label' }, room.title)
          )
        )
      )
    )
  );
};

export default ImageGallery;