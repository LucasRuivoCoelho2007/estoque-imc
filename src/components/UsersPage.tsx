import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Form, Input, Modal, Select, Space, Table, Tag, message } from 'antd'
import { ApiError, api } from '../api'

type User = {
  id: string
  name: string
  email: string
  role: 'admin' | 'stock_manager' | 'requester'
  active: boolean
  departmentId: string | null
  createdAt: string
}

type Department = { id: string; name: string; active: boolean }

const roleLabels: Record<User['role'], string> = {
  admin: 'Administrador',
  stock_manager: 'Responsável pelo almoxarifado',
  requester: 'Solicitante',
}

export function UsersPage({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<User[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [selected, setSelected] = useState<User | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form] = Form.useForm()
  const [messageApi, contextHolder] = message.useMessage()

  // Carrega os usuários e os setores usados na associação de cada conta.
  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await api<{ users: User[] }>('/users')
      setUsers(result.users)
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) return
      setError(requestError instanceof Error ? requestError.message : 'Não foi possível carregar usuários.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void Promise.resolve().then(loadUsers) }, [loadUsers])

  useEffect(() => {
    api<{ departments: Department[] }>('/departments')
      .then((result) => setDepartments(result.departments))
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : 'Não foi possível carregar os setores.')
      })
  }, [])

  function openCreate() {
    setSelected(null)
    setIsCreating(true)
    form.resetFields()
    form.setFieldsValue({ role: 'requester', active: true })
  }

  function openEdit(user: User) {
    setSelected(user)
    setIsCreating(false)
    form.setFieldsValue({ ...user, password: undefined })
  }

  async function save() {
    try {
      const values = await form.validateFields()
      if (isCreating) {
        await api('/users', { method: 'POST', body: JSON.stringify(values) })
      } else if (selected) {
        await api(`/users/${selected.id}`, { method: 'PATCH', body: JSON.stringify(values) })
      }
      setSelected(null)
      setIsCreating(false)
      await loadUsers()
      messageApi.success(isCreating ? 'Usuário criado.' : 'Usuário atualizado.')
    } catch (requestError) {
      if (requestError && typeof requestError === 'object' && 'errorFields' in requestError) return
      messageApi.error(requestError instanceof Error ? requestError.message : 'Não foi possível salvar o usuário.')
    }
  }

  function confirmStatusChange(user: User) {
    const activating = !user.active
    const action = activating ? 'Ativar' : 'Desativar'

    Modal.confirm({
      centered: true,
      title: `${action} conta`,
      content: activating
        ? `Deseja ativar a conta de ${user.name}? A pessoa poderá acessar o sistema novamente.`
        : `Deseja desativar a conta de ${user.name}? A pessoa perderá o acesso ao sistema.`,
      okText: action,
      cancelText: 'Cancelar',
      okButtonProps: { danger: !activating },
      transitionName: 'ant-fade',
      maskTransitionName: 'ant-fade',
      onOk: async () => {
        try {
          await api(`/users/${user.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ active: activating }),
          })
          await loadUsers()
          messageApi.success(`Conta ${activating ? 'ativada' : 'desativada'}.`)
        } catch (requestError) {
          messageApi.error(requestError instanceof Error ? requestError.message : 'Falha ao alterar status.')
          throw requestError
        }
      },
    })
  }

  const editingSelf = selected?.id === currentUserId
  const columns = [
    { title: 'Nome', dataIndex: 'name', key: 'name' },
    { title: 'E-mail', dataIndex: 'email', key: 'email' },
    { title: 'Setor', dataIndex: 'departmentId', key: 'departmentId', render: (id: string | null) => departments.find((department) => department.id === id)?.name ?? 'Sem setor' },
    { title: 'Perfil', dataIndex: 'role', key: 'role', render: (role: User['role']) => roleLabels[role] },
    { title: 'Status', dataIndex: 'active', key: 'active', render: (active: boolean) => <Tag color={active ? 'green' : 'default'}>{active ? 'Ativo' : 'Inativo'}</Tag> },
    {
      title: 'Ações', key: 'actions',
      render: (_: unknown, user: User) => (
        <Space>
          <Button onClick={() => openEdit(user)}>Editar</Button>
          {user.id !== currentUserId && (
            <Button danger={!user.active} onClick={() => confirmStatusChange(user)}>
              {user.active ? 'Desativar' : 'Ativar'}
            </Button>
          )}
        </Space>
      ),
    },
  ]

  return (
    <section className="app-page">
      {contextHolder}
      <Space style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>Usuários</h2>
        <Button type="primary" onClick={openCreate}>Novo usuário</Button>
      </Space>
      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}
      <Table rowKey="id" columns={columns} dataSource={users} loading={loading} scroll={{ x: 900 }} />
      <Modal
        title={isCreating ? 'Novo usuário' : 'Editar usuário'}
        open={isCreating || Boolean(selected)}
        onOk={() => void save()}
        onCancel={() => { setSelected(null); setIsCreating(false) }}
        okText="Salvar"
        cancelText="Cancelar"
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item label="Nome" name="name" rules={[{ required: true, message: 'Informe o nome.' }, { max: 160, message: 'O nome deve ter no máximo 160 caracteres.' }]}><Input maxLength={160} /></Form.Item>
          <Form.Item label="E-mail" name="email" rules={[{ required: true, message: 'Informe o e-mail.' }, { type: 'email', message: 'Informe um e-mail válido.' }]}><Input maxLength={254} /></Form.Item>
          <Form.Item label="Perfil" name="role" rules={[{ required: true, message: 'Selecione um perfil.' }]}>
            <Select disabled={editingSelf} options={Object.entries(roleLabels).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
          <Form.Item label="Setor" name="departmentId" rules={[{ required: true, message: 'Associe o usuário a um setor.' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Selecione um setor"
              options={departments.filter((department) => department.active).map((department) => ({ value: department.id, label: department.name }))}
            />
          </Form.Item>
          {!isCreating && (
            <Form.Item label="Status" name="active" rules={[{ required: true, message: 'Selecione um status.' }]}>
              <Select disabled={editingSelf} options={[{ value: true, label: 'Ativo' }, { value: false, label: 'Inativo' }]} />
            </Form.Item>
          )}
          <Form.Item
            label={isCreating ? 'Senha inicial' : 'Nova senha (opcional)'}
            name="password"
            rules={[
              { required: isCreating, message: 'Informe a senha inicial.' },
              { min: 8, message: 'A senha deve ter pelo menos 8 caracteres.' },
            ]}
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
        </Form>
      </Modal>
    </section>
  )
}
