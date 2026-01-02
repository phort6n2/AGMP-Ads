'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import { Upload, Loader2 } from 'lucide-react'

export function SyncActions({ pendingCount }: { pendingCount: number }) {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const handleSyncAll = async () => {
    if (pendingCount === 0) return

    setLoading(true)
    try {
      const response = await fetch('/api/sync/batch', {
        method: 'POST',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to sync')
      }

      toast({
        title: 'Sync Complete',
        description: `Successfully synced ${data.successful} conversions. ${data.failed} failed.`,
        variant: data.failed > 0 ? 'default' : 'success',
      })

      router.refresh()
    } catch (error: any) {
      toast({
        title: 'Sync Failed',
        description: error.message || 'Failed to sync conversions',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
      <div>
        <p className="font-medium">
          {pendingCount} conversion{pendingCount !== 1 ? 's' : ''} ready to sync
        </p>
        <p className="text-sm text-muted-foreground">
          Upload all pending conversions to Google Ads
        </p>
      </div>
      <Button onClick={handleSyncAll} disabled={loading || pendingCount === 0}>
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Syncing...
          </>
        ) : (
          <>
            <Upload className="h-4 w-4 mr-2" />
            Sync All
          </>
        )}
      </Button>
    </div>
  )
}
