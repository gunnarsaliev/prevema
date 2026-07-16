import { render, screen, fireEvent } from '@testing-library/react'
import PageHeader from '@/app/(frontend)/dash/components/page-header'

describe('PageHeader', () => {
  it('renders the title', () => {
    render(<PageHeader title="Participant Roles" />)
    expect(screen.getByRole('heading', { name: 'Participant Roles' })).toBeInTheDocument()
  })

  it('does not render an info icon when no description is given', () => {
    render(<PageHeader title="Participant Roles" />)
    expect(screen.queryByLabelText('More info')).not.toBeInTheDocument()
  })

  it('renders an info icon when a description is given', () => {
    render(<PageHeader title="Participant Roles" description="Roles scoped to this event" />)
    expect(screen.getByLabelText('More info')).toBeInTheDocument()
  })

  it('renders newAction as a link when href is given', () => {
    render(
      <PageHeader
        title="Participants"
        newAction={{ label: '+ Add New', href: '/dash/participants/create' }}
      />,
    )
    const link = screen.getByRole('link', { name: '+ Add New' })
    expect(link).toHaveAttribute('href', '/dash/participants/create')
  })

  it('calls onClick when newAction button is clicked', () => {
    const onClick = vi.fn()
    render(<PageHeader title="Participants" newAction={{ label: '+ Add New', onClick }} />)
    fireEvent.click(screen.getByRole('button', { name: '+ Add New' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('renders rainbowAction disabled and does not fire onClick when clicked', () => {
    const onClick = vi.fn()
    render(
      <PageHeader
        title="Participants"
        rainbowAction={{
          label: 'Generate with Prevema',
          onClick,
          disabled: true,
          tooltip: 'Select participants first',
        }}
      />,
    )
    const button = screen.getByRole('button', { name: /Generate with Prevema/i })
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('calls onClick when an enabled rainbowAction is clicked', () => {
    const onClick = vi.fn()
    render(
      <PageHeader title="Participants" rainbowAction={{ label: 'Generate with Prevema', onClick }} />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Generate with Prevema/i }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('renders tabs with the active one marked current', () => {
    render(
      <PageHeader
        title="My Work"
        tabs={[
          { label: 'Table', href: '/dash/work', active: true },
          { label: 'Calendar', href: '/dash/work/calendar' },
        ]}
      />,
    )
    expect(screen.getByRole('link', { name: 'Table' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Calendar' })).not.toHaveAttribute('aria-current')
  })

  it('renders the moreMenu trigger when moreMenu items are given', () => {
    render(
      <PageHeader
        title="All Participants"
        moreMenu={[{ label: 'Partner Types', href: '/dash/partner-types' }]}
      />,
    )
    expect(screen.getByLabelText('More options')).toBeInTheDocument()
  })

  it('does not render the moreMenu trigger when no moreMenu is given', () => {
    render(<PageHeader title="All Participants" />)
    expect(screen.queryByLabelText('More options')).not.toBeInTheDocument()
  })

  it('renders arbitrary toolbar content', () => {
    render(<PageHeader title="Participant Roles" toolbar={<span>3 participant roles</span>} />)
    expect(screen.getByText('3 participant roles')).toBeInTheDocument()
  })
})
