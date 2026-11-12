import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Form, Input, Modal, Space, Table, message } from 'antd'
import { ApiError, api } from '../api'

type Department = {
  id: string
  name: string
  description: string | null
  active: boolean
}

export function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [selected, setSelected] = useState<Department | null>(null)
  const [creating, setCreating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form] = Form.useForm()
  const [messageApi, contextHolder] = message.useMessage()

  // Carrega e mantém sincronizada a lista de setores administráveis.
  const loadDepartments = useCallback(async () => {
    try {
      const result = await api<{ departments: Department[] }>('/departments')
      setDepartments(result.departments)
      setError('')
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) return
      setError(requestError instanceof Error ? requestError.message : 'Não foi possível carregar os setores.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void Promise.resolve().then(loadDepartments) }, [loadDepartments])

  function openCreate() {
    setSelected(null)
    setCreating(true)
    form.resetFields()
  }

  function openEdit(department: Department) {
    setSelected(department)
    setCreating(false)
    form.setFieldsValue(department)
  }

  async function save() {
    try {
      const values = await form.validateFields()
      if (creating) {
        await api('/departments', { method: 'POST', body: JSON.stringify(values) })
      } else if (selected) {
        await api(`/departments/${selected.id}`, { method: 'PATCH', body: JSON.stringify(values) })
      }
      setSelected(null)
      setCreating(false)
      await loadDepartments()
      messageApi.success(creating ? 'Setor cadastrado.' : 'Setor atualizado.')
    } catch (requestError) {
      if (requestError && typeof requestError === 'object' && 'errorFields' in requestError) return
      messageApi.error(requestError instanceof Error ? requestError.message : 'Não foi possível salvar o setor.')
    }
  }

  const columns = [
    { title: 'Setor', dataIndex: 'name', key: 'name' },
    { title: 'Descrição', dataIndex: 'description', key: 'description', render: (value: string | null) => value || '—' },
    { title: 'Status', dataIndex: 'active', key: 'active', render: (active: boolean) => active ? 'Ativo' : 'Inativo' },
    { title: 'Ações', key: 'actions', render: (_: unknown, department: Department) => <Button onClick={() => openEdit(department)}>Editar</Button> },
  ]

  return (
    <section className="app-page">
      {contextHolder}
      <Space style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>Setores</h2>
        <Button type="primary" onClick={openCreate}>Novo setor</Button>
      </Space>
      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}
      <Table rowKey="id" columns={columns} dataSource={departments} loading={loading} scroll={{ x: 600 }} />
      <Modal
        title={creating ? 'Novo setor' : 'Editar setor'}
        open={creating || Boolean(selected)}
        onOk={() => void save()}
        onCancel={() => { setSelected(null); setCreating(false) }}
        okText="Salvar"
        cancelText="Cancelar"
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item label="Nome" name="name" rules={[{ required: true, whitespace: true, message: 'Informe o nome do setor.' }, { max: 50, message: 'Use no máximo 50 caracteres.' }]}>
            <Input maxLength={50} />
          </Form.Item>
          <Form.Item label="Descrição" name="description" rules={[{ max: 255, message: 'Use no máximo 255 caracteres.' }]}>
            <Input.TextArea rows={3} maxLength={255} />
          </Form.Item>
        </Form>
      </Modal>
    </section>
  )
}
