import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ImageUploadField } from './ImageUploadField'

describe('ImageUploadField', () => {
  it('refuses a file that is not an image and does not change the value', () => {
    const onChange = vi.fn()
    render(<ImageUploadField label="Capa" value="" maxSide={300} onChange={onChange} />)
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const document_ = new File(['%PDF'], 'capa.pdf', { type: 'application/pdf' })
    fireEvent.change(input, { target: { files: [document_] } })
    return screen.findByRole('alert').then((alert) => {
      expect(alert).toHaveTextContent('Escolha um arquivo de imagem')
      expect(onChange).not.toHaveBeenCalled()
    })
  })

  it('offers to remove an existing image, and clears it', async () => {
    const onChange = vi.fn()
    render(<ImageUploadField label="Capa" value="data:image/jpeg;base64,AAA" maxSide={300} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remover' }))
    expect(onChange).toHaveBeenCalledWith('')
  })
})
