import { Suspense } from 'react'
import { headers as getHeaders } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ImageTemplatesList } from './image-templates/components/ImageTemplatesList'
import { EmailTemplatesList } from './email-templates/components/EmailTemplatesList'
import { MediaList } from './components/MediaList'
import { AssetsGridSkeleton } from './components/AssetsGridSkeleton'
import { ImageIcon, Mail, FileImage } from 'lucide-react'
import { getUserOrganizationIds } from '@/access/utilities'
import {
  getCachedImageTemplates,
  getCachedEmailTemplates,
  getCachedMedia,
} from '@/lib/cached-queries'
import { PageHeader } from '@/components/layout/page-header'

async function ImageTemplatesData({ organizationIds }: { organizationIds: number[] }) {
  const docs = await getCachedImageTemplates(organizationIds)
  return <ImageTemplatesList templates={docs as any} />
}

async function EmailTemplatesData({ organizationIds }: { organizationIds: number[] }) {
  const docs = await getCachedEmailTemplates(organizationIds)
  return <EmailTemplatesList templates={docs as any} />
}

async function MediaData({ organizationIds }: { organizationIds: number[] }) {
  const docs = await getCachedMedia(organizationIds)
  return <MediaList media={docs as any} />
}

export default async function AssetsPage() {
  const headers = await getHeaders()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers })

  if (!user) redirect('/admin/login')

  const rawOrgIds = await getUserOrganizationIds(payload, user)
  const organizationIds = rawOrgIds.map(Number)

  return (
    <>
      <PageHeader
        title="Assets"
        description="Create and manage the media and templates used across your events."
        tooltip="Assets library"
      />
      <Tabs defaultValue="image-templates" className="w-full flex-col">
        <div className="container -mx-0 mb-2 border-b">
          <TabsList
            variant="line"
            className="-mx-8 h-auto gap-4 overflow-x-auto rounded-none bg-background px-8"
          >
            <TabsTrigger
              value="image-templates"
              className="flex-none gap-2 px-0 py-3 data-[state=active]:text-foreground"
            >
              <ImageIcon className="size-4" />
              Image Templates
            </TabsTrigger>
            <TabsTrigger
              value="email-templates"
              className="flex-none gap-2 px-0 py-3 data-[state=active]:text-foreground"
            >
              <Mail className="size-4" />
              Email Templates
            </TabsTrigger>
            <TabsTrigger
              value="media"
              className="flex-none gap-2 px-0 py-3 data-[state=active]:text-foreground"
            >
              <FileImage className="size-4" />
              Media
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="container pb-32">
          <TabsContent value="image-templates" className="mt-0">
            <Suspense fallback={<AssetsGridSkeleton />}>
              <ImageTemplatesData organizationIds={organizationIds} />
            </Suspense>
          </TabsContent>

          <TabsContent value="email-templates" className="mt-0">
            <Suspense fallback={<AssetsGridSkeleton />}>
              <EmailTemplatesData organizationIds={organizationIds} />
            </Suspense>
          </TabsContent>

          <TabsContent value="media" className="mt-0">
            <Suspense fallback={<AssetsGridSkeleton />}>
              <MediaData organizationIds={organizationIds} />
            </Suspense>
          </TabsContent>
        </div>
      </Tabs>
    </>
  )
}
