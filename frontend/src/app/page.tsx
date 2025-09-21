import { redirect } from 'next/navigation'

export default function Home() {
  // 统一通过服务端重定向到 Landing Page，避免客户端闪烁与竞态
  redirect('/landing')
}
