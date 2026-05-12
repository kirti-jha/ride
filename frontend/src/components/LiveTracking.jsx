import React, { useState, useEffect } from 'react'
import { LoadScript, GoogleMap, Marker } from '@react-google-maps/api'

const containerStyle = {
    width: '100%',
    height: '100%',
};

const center = {
    lat: -3.745,
    lng: -38.523
};

const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const LiveTracking = () => {
    const [ currentPosition, setCurrentPosition ] = useState(center);

    useEffect(() => {
        if (!navigator.geolocation) {
            return undefined;
        }

        navigator.geolocation.getCurrentPosition((position) => {
            const { latitude, longitude } = position.coords;
            setCurrentPosition({
                lat: latitude,
                lng: longitude
            });
        });

        const watchId = navigator.geolocation.watchPosition((position) => {
            const { latitude, longitude } = position.coords;
            setCurrentPosition({
                lat: latitude,
                lng: longitude
            });
        });

        return () => navigator.geolocation.clearWatch(watchId);
    }, []);

    useEffect(() => {
        if (!navigator.geolocation) {
            return undefined;
        }

        const updatePosition = () => {
            navigator.geolocation.getCurrentPosition((position) => {
                const { latitude, longitude } = position.coords;

                console.log('Position updated:', latitude, longitude);
                setCurrentPosition({
                    lat: latitude,
                    lng: longitude
                });
            });
        };

        updatePosition(); // Initial position update

        const intervalId = setInterval(updatePosition, 1000); // Update every 10 seconds
        return () => clearInterval(intervalId);
    }, []);

    if (!googleMapsApiKey || googleMapsApiKey.includes('your_google_maps_api_key')) {
        return (
            <div className='h-full w-full bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-700 text-white flex flex-col items-center justify-center p-6 text-center'>
                <div className='max-w-sm space-y-3'>
                    <h3 className='text-2xl font-semibold'>Live location preview</h3>
                    <p className='text-sm text-zinc-200'>Demo mode is active because a browser Google Maps key has not been configured.</p>
                    <div className='rounded-2xl bg-white/10 p-4 backdrop-blur'>
                        <p className='text-sm'>Latitude: {currentPosition.lat.toFixed(4)}</p>
                        <p className='text-sm'>Longitude: {currentPosition.lng.toFixed(4)}</p>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <LoadScript googleMapsApiKey={googleMapsApiKey}>
            <GoogleMap
                mapContainerStyle={containerStyle}
                center={currentPosition}
                zoom={15}
            >
                <Marker position={currentPosition} />
            </GoogleMap>
        </LoadScript>
    )
}

export default LiveTracking
