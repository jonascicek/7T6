import React from 'react'
import PageLayout from '../components/PageLayout'

export default function AboutPage() {
  return (
    <PageLayout withFooter containerClassName="bg-white text-black">
      <section className="mx-auto min-h-[calc(100vh-11rem)] max-w-[1000px] px-5 pb-16 pt-14 md:px-8">
        <h1 className="text-xl font-medium uppercase tracking-[0.16em]">Über uns – 7T6</h1>
        <div className="mt-6 max-w-2xl space-y-5 text-sm leading-relaxed text-neutral-700">
          <p><strong className="font-semibold text-black">Defined by Detail.</strong></p>
          <p>7T6 steht für zeitloses Design, ausgewählte Produkte und einen klaren Anspruch an Qualität.</p>
          <p>Unsere Inspiration ist die Verbindung aus Ästhetik, Individualität und modernem Stil. Wir glauben an durchdachte Designs, hochwertige Details und Produkte, die für sich selbst sprechen.</p>
          <p>Mit 7T6 verfolgen wir eine klare Vision: eine Marke zu schaffen, die durch Charakter, Beständigkeit und ihren eigenen Stil überzeugt.</p>
          <p><strong className="font-semibold text-black">7T6 – Made with Intention.</strong></p>
        </div>
      </section>
    </PageLayout>
  )
}
