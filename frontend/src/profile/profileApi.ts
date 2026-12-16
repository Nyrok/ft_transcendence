import { request } from '../api/request'
import type { User } from '../auth/user'

export const updateProfile = (pseudo: string, email: string) => request<User>('/api/profile', { pseudo, email })
export const changePassword = (current: string, password: string) => request<User>('/api/profile/password', { current, password })
export const uploadAvatar = (file: File) => request<User>('/api/avatar', file)
export const deleteAccount = (password: string) => request<object>('/api/account/delete', { password })
export const removeAvatar = () => request<User>('/api/avatar/remove', {})
