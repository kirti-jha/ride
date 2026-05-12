import React from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'

export const UserLogout = () => {

    const token = localStorage.getItem('user-token')
    const navigate = useNavigate()

    React.useEffect(() => {
        axios.get(`${import.meta.env.VITE_BASE_URL}/users/logout`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }).then((response) => {
            if (response.status === 200) {
                localStorage.removeItem('user-token')
                navigate('/login')
            }
        }).catch(() => {
            localStorage.removeItem('user-token')
            navigate('/login')
        })
    }, [ navigate, token ])

    return (
        <div>UserLogout</div>
    )
}

export default UserLogout
