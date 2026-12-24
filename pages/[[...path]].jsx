import dynamic from 'next/dynamic'
import Head from 'next/head'
const Portal = dynamic(()=>import('../App'),{ssr:false})
export default function Home(){
  return <><Head><title>UMADEMATS - Portal</title>
    <meta name="viewport" content="width=device-width, initial-scale=1"/>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Bangers&family=Inter:wght@400;700;900&family=Merriweather:wght@300;400;700&family=Montserrat:wght@300;400;700;900&display=swap"/>
  </Head><Portal/></>
}
