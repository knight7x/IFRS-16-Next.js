import { SignUp } from '@clerk/nextjs'

export default function Page() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0d1117'
    }}>
      <SignUp 
        fallbackRedirectUrl="/" 
        signInFallbackRedirectUrl="/"
      />
    </div>
  )
}
